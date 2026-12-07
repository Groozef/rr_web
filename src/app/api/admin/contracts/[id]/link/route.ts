import { NextResponse } from 'next/server';
import { db } from '@/server/db';
import { logAdmin } from '@/server/adminlog';
import { contractsEnabled, requireAdmin } from '@/server/admin';
import { createLink } from '@/server/links';
import { CONFIG } from '@/lib/config';

export const dynamic = 'force-dynamic';

// Новая одноразовая ссылка на подписание (час). Прежние рабочие ссылки на этот договор гасятся.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  if (!contractsEnabled()) return NextResponse.json({ error: 'Договоры выключены (CONTRACTS_ENABLED)' }, { status: 403 });
  const { id } = await params;

  const contract = await db.contract.findUnique({ where: { id } });
  if (!contract) return NextResponse.json({ error: 'Договор не найден' }, { status: 404 });
  if (contract.status === 'signed' || contract.status === 'void') return NextResponse.json({ error: 'Договор уже подписан или аннулирован' }, { status: 409 });

  const now = new Date();
  await db.shareLink.updateMany({ where: { contractId: id, kind: 'contract', consumedAt: null, expiresAt: { gt: now } }, data: { expiresAt: now } });
  const { token } = await createLink({ kind: 'contract', contractId: id });
  await db.contract.update({ where: { id }, data: { status: 'sent' } });
  await logAdmin('Ссылка на подписание', id);
  return NextResponse.json({ url: `${new URL(req.url).origin}/s/${token}`, ttlMinutes: CONFIG.linkTtlMinutes });
}
