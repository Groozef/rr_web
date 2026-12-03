import { NextResponse } from 'next/server';
import { db } from '@/server/db';
import { guard } from '@/server/antispam';

const TYPES = new Set(['rec_shown', 'rec_click', 'cart_remove']);

export async function POST(req: Request) {
  const blocked = await guard(req, { name: 'ev', limit: 200, windowSec: 600, maxBytes: 10_000 });
  if (blocked) return blocked;
  try {
    const body = await req.json();
    const sessionId = String(body.sessionId ?? '').slice(0, 64);
    const events = Array.isArray(body.events) ? body.events.slice(0, 20) : [];
    const data = events
      .filter((e: { type?: string }) => typeof e?.type === 'string' && TYPES.has(e.type))
      .map((e: { type: string; eventId?: string; payload?: unknown }) => {
        const payload = JSON.stringify(e.payload ?? {}).length <= 1000 ? (e.payload ?? {}) : {};
        return { sessionId, type: e.type, eventId: String(e.eventId ?? '').slice(0, 40) || null, payload: payload as object };
      });
    if (sessionId && data.length) await db.eventLog.createMany({ data });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
