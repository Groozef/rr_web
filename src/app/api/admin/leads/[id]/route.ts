import { NextResponse } from 'next/server';
import { db } from '@/server/db';
import { logAdmin } from '@/server/adminlog';
import { requireAdmin } from '@/server/admin';

export const dynamic = 'force-dynamic';

// Окончательное удаление: только из архива, и только если нет подписанного договора (его хранить обязаны).
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const { id } = await params;
  const lead = await db.lead.findUnique({ where: { id }, select: { status: true } });
  if (!lead) return NextResponse.json({ error: 'Заявка не найдена' }, { status: 404 });
  if (lead.status !== 'archived') return NextResponse.json({ error: 'Удалять можно только заявки из архива. Сначала переведите в «Архив».' }, { status: 400 });
  const signed = await db.contract.count({ where: { leadId: id, status: 'signed' } });
  if (signed) return NextResponse.json({ error: 'У заявки есть подписанный договор: его нельзя удалить.' }, { status: 400 });
  await db.$transaction([
    db.contract.deleteMany({ where: { leadId: id } }),
    db.lead.delete({ where: { id } }),
  ]);
  await logAdmin('Заявка удалена', id);
  return NextResponse.json({ ok: true });
}
