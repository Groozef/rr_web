import { NextResponse } from 'next/server';
import { db } from '@/server/db';
import { requireAdmin } from '@/server/admin';
import { logAdmin } from '@/server/adminlog';
import { onLeadDialog } from '@/server/events';

export const dynamic = 'force-dynamic';

/** Результат звонка по заявке: дозвонились или недозвон (перенос на ближайшее окно, если нужно). */
export async function POST(req: Request) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const b = (await req.json().catch(() => null)) as { id?: string; result?: string } | null;
  if (!b || typeof b.id !== 'string' || !['reached', 'missed', 'reset'].includes(b.result ?? '')) return NextResponse.json({ error: 'Неверный запрос' }, { status: 400 });
  const lead = await db.lead.findUnique({ where: { id: b.id }, select: { id: true, name: true } });
  if (!lead) return NextResponse.json({ error: 'Заявка не найдена' }, { status: 404 });
  await db.lead.update({ where: { id: lead.id }, data: { callResult: b.result === 'reset' ? null : b.result } });
  await logAdmin(b.result === 'reached' ? 'Дозвонились' : b.result === 'missed' ? 'Недозвон' : 'Звонок сброшен', lead.id, lead.name);
  if (b.result === 'reached') await onLeadDialog(lead.id);
  return NextResponse.json({ ok: true });
}
