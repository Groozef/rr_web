import { NextResponse } from 'next/server';
import { db } from '@/server/db';
import { requireAdmin } from '@/server/admin';
import { LEAD_STATUS } from '@/server/leadform';
import { onLeadDialog } from '@/server/events';

export const dynamic = 'force-dynamic';

// Менеджер меняет статус заявки (после «Подтверждена» клиент больше не может править анкету).
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const { id } = await params;
  const b = await req.json().catch(() => null);
  const status = typeof b?.status === 'string' ? b.status : '';
  if (!(status in LEAD_STATUS)) return NextResponse.json({ error: 'Неизвестный статус' }, { status: 400 });
  const res = await db.lead.updateMany({ where: { id }, data: { status } });
  if (res.count !== 1) return NextResponse.json({ error: 'Заявка не найдена' }, { status: 404 });
  if (status === 'in_work') await onLeadDialog(id);
  return NextResponse.json({ ok: true });
}
