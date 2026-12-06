import { NextResponse } from 'next/server';
import { db } from '@/server/db';
import { requireAdmin } from '@/server/admin';

export const dynamic = 'force-dynamic';

// Включить или отключить сотрудника (отключённый не входит и не получает уведомлений).
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const { id } = await params;
  const b = await req.json().catch(() => null);
  const res = await db.tgUser.updateMany({ where: { id }, data: { active: !!b?.active } });
  return res.count ? NextResponse.json({ ok: true }) : NextResponse.json({ error: 'Не найден' }, { status: 404 });
}
