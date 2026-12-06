import { NextResponse } from 'next/server';
import { db } from '@/server/db';
import { requireAdmin } from '@/server/admin';

export const dynamic = 'force-dynamic';

// Закрыть или открыть задачу заново.
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const { id } = await params;
  const b = await req.json().catch(() => null);
  const done = b?.status === 'done';
  const res = await db.task.updateMany({ where: { id }, data: { status: done ? 'done' : 'open', doneAt: done ? new Date() : null } });
  return res.count ? NextResponse.json({ ok: true }) : NextResponse.json({ error: 'Задача не найдена' }, { status: 404 });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const { id } = await params;
  await db.task.deleteMany({ where: { id } });
  return NextResponse.json({ ok: true });
}
