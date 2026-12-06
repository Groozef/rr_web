import { NextResponse } from 'next/server';
import { db } from '@/server/db';
import { requireAdmin } from '@/server/admin';
import { parseDue } from '@/lib/tasks';

export const dynamic = 'force-dynamic';

const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');

// Новая задача (менеджер или руководитель). Срок: «2026-12-07 17:00» по времени Казахстана.
export async function POST(req: Request) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const b = await req.json().catch(() => null);
  const title = clean(b?.title, 200);
  if (title.length < 2) return NextResponse.json({ error: 'Опишите задачу' }, { status: 400 });
  const assigneeId = typeof b?.assigneeId === 'string' && b.assigneeId ? b.assigneeId : null;
  if (assigneeId && !(await db.tgUser.findUnique({ where: { id: assigneeId } }))) return NextResponse.json({ error: 'Сотрудник не найден' }, { status: 400 });
  const dueAt = b?.dueAt ? parseDue(String(b.dueAt)) : null;
  if (b?.dueAt && !dueAt) return NextResponse.json({ error: 'Срок: например 2026-12-07 17:00' }, { status: 400 });
  const t = await db.task.create({ data: { title, note: clean(b?.note, 500) || null, assigneeId, dueAt, leadId: clean(b?.leadId, 40) || null } });
  return NextResponse.json({ id: t.id });
}
