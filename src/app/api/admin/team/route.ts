import { NextResponse } from 'next/server';
import { db } from '@/server/db';
import { requireAdmin } from '@/server/admin';

export const dynamic = 'force-dynamic';

// Руководитель добавляет сотрудника по Telegram ID (сотрудник узнаёт его, написав боту /start).
export async function POST(req: Request) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const b = await req.json().catch(() => null);
  const telegramId = String(b?.telegramId ?? '').trim();
  const name = String(b?.name ?? '').replace(/\s+/g, ' ').trim().slice(0, 60);
  const role = b?.role === 'owner' ? 'owner' : 'manager';
  if (!/^\d{5,15}$/.test(telegramId)) return NextResponse.json({ error: 'Telegram ID — это число (его показывает бот по команде /start)' }, { status: 400 });
  if (name.length < 2) return NextResponse.json({ error: 'Укажите имя сотрудника' }, { status: 400 });
  const u = await db.tgUser.upsert({ where: { telegramId }, update: { name, role, active: true }, create: { telegramId, name, role } });
  return NextResponse.json({ id: u.id });
}
