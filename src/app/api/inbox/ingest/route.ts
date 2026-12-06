import { NextResponse } from 'next/server';
import { bearerOk } from '@/server/secrets';
import { ingest } from '@/server/inbox';

export const dynamic = 'force-dynamic';

// Общий вход для любого источника (Make, n8n, скрипт): POST {channel, contact, name?, text, venue?, externalId?}
// Доступ: Authorization: Bearer <INBOX_TOKEN>
export async function POST(req: Request) {
  if (!bearerOk(req, 'INBOX_TOKEN')) return NextResponse.json({ error: 'Нет доступа' }, { status: 401 });
  const b = await req.json().catch(() => null);
  if (!b || typeof b.text !== 'string' || typeof b.contact !== 'string') return NextResponse.json({ error: 'Нужны contact и text' }, { status: 400 });
  const channel = b.channel === 'instagram' ? 'instagram' : b.channel === 'whatsapp' ? 'whatsapp' : 'other';
  return NextResponse.json(await ingest({ channel, contact: b.contact, name: b.name, text: b.text, venue: b.venue === 'resto' ? 'resto' : b.venue === 'hall' ? 'hall' : null, externalId: typeof b.externalId === 'string' ? b.externalId : null }));
}
