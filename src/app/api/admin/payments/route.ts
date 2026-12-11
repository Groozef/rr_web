import { NextResponse } from 'next/server';
import { db } from '@/server/db';
import { adminActor, requireAdmin } from '@/server/admin';
import { logAdmin } from '@/server/adminlog';
import { onPrepayment } from '@/server/events';
import { parsePayment } from '@/lib/payment';

export const dynamic = 'force-dynamic';
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** «Предоплата получена» в карточке договора: добавить платёж или удалить ошибочный. */
export async function POST(req: Request) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const b = (await req.json().catch(() => null)) as { action?: string; contractId?: string; id?: string; data?: unknown } | null;
  if (!b) return bad('Пустой запрос');
  const actor = (await adminActor()) ?? 'админ';

  if (b.action === 'delete') {
    const p = typeof b.id === 'string' ? await db.payment.findUnique({ where: { id: b.id } }) : null;
    if (!p) return bad('Платёж не найден', 404);
    await db.payment.delete({ where: { id: p.id } });
    await logAdmin('Предоплата удалена', p.contractId, `${p.amount} ₸ ${p.method}`);
    return NextResponse.json({ ok: true });
  }

  const contract = typeof b.contractId === 'string' ? await db.contract.findUnique({ where: { id: b.contractId } }) : null;
  if (!contract) return bad('Договор не найден', 404);
  if (contract.status === 'void') return bad('Договор аннулирован');
  const p = parsePayment(b.data);
  if ('error' in p) return bad(p.error);
  const row = await db.payment.create({ data: { contractId: contract.id, ...p.data, actor } });
  await logAdmin('Предоплата получена', contract.id, `${p.data.amount} ₸ ${p.data.method}`);
  await onPrepayment(row.id);
  return NextResponse.json({ ok: true, id: row.id });
}
