import { NextResponse } from 'next/server';
import { onContractSigned } from '@/server/events';
import { db } from '@/server/db';
import { clientIp, guard, sha } from '@/server/antispam';
import { contractsEnabled } from '@/server/admin';
import { authorizeView } from '@/server/links';
import { contractFingerprint, CONTRACT_VERSION } from '@/lib/contract';

export const dynamic = 'force-dynamic';

const PNG_DATA_URL = /^data:image\/png;base64,([A-Za-z0-9+/=]+)$/;

// Подписание договора клиентом. Доступ только у браузера, который «забрал» ссылку (cookie).
export async function POST(req: Request) {
  const blocked = await guard(req, { name: 'sign', limit: 20, windowSec: 3600, maxBytes: 450_000 });
  if (blocked) return blocked;
  if (!contractsEnabled()) return NextResponse.json({ error: 'Подписание временно недоступно' }, { status: 403 });

  const b = await req.json().catch(() => null);
  if (!b || typeof b.linkId !== 'string') return NextResponse.json({ error: 'Неверный запрос' }, { status: 400 });

  const auth = await authorizeView(b.linkId);
  if ('error' in auth) return NextResponse.json({ error: 'Ссылка недействительна или истекла. Попросите менеджера выдать новую.' }, { status: 403 });
  const { link } = auth;
  if (link.kind !== 'contract' || !link.contractId) return NextResponse.json({ error: 'Неверная ссылка' }, { status: 400 });
  if (link.consumedAt) return NextResponse.json({ error: 'Договор уже подписан' }, { status: 409 });

  const contract = await db.contract.findUnique({ where: { id: link.contractId } });
  if (!contract || contract.status !== 'sent') return NextResponse.json({ error: 'Договор недоступен для подписания' }, { status: 409 });

  const name = typeof b.name === 'string' ? b.name.replace(/\s+/g, ' ').trim() : '';
  if (name.length < 3 || name.length > 120) return NextResponse.json({ error: 'Укажите ФИО' }, { status: 400 });
  if (b.agree !== true) return NextResponse.json({ error: 'Подтвердите согласие с условиями договора' }, { status: 400 });

  const m = typeof b.signature === 'string' ? PNG_DATA_URL.exec(b.signature) : null;
  if (!m) return NextResponse.json({ error: 'Нарисуйте подпись' }, { status: 400 });
  const bytes = Buffer.from(m[1], 'base64');
  const isPng = bytes.length > 200 && bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (!isPng || bytes.length > 300_000) return NextResponse.json({ error: 'Подпись не принята. Нарисуйте её ещё раз.' }, { status: 400 });

  // целостность: то, что подписывается, совпадает с текстом, зафиксированным при создании
  const expect = sha(contractFingerprint(contract.templateVersion, contract.terms, contract.body));
  if (expect !== contract.contentHash) return NextResponse.json({ error: 'Текст договора изменён. Обратитесь к менеджеру.' }, { status: 409 });

  const signedAt = new Date();
  await db.$transaction([
    db.contract.update({
      where: { id: contract.id },
      data: { status: 'signed', signedAt, signerName: name, signature: b.signature, signerIp: clientIp(req), signerUa: (req.headers.get('user-agent') ?? '').slice(0, 300) },
    }),
    db.shareLink.update({ where: { id: link.id }, data: { consumedAt: signedAt } }),
    db.eventLog.create({ data: { sessionId: 'server', type: 'contract_signed', payload: { contractId: contract.id, version: CONTRACT_VERSION } } }),
  ]);
  await onContractSigned(contract.id);
  return NextResponse.json({ ok: true, signedAt: signedAt.toISOString(), hash: contract.contentHash });
}
