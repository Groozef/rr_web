import { db } from './db';
import { renderContractPdf } from './contract-pdf';
import type { ContractSection } from '@/lib/contract';

/** PDF договора по id и имя файла; null, если договора нет. */
export async function contractPdf(id: string): Promise<{ bytes: Uint8Array; filename: string } | null> {
  const c = await db.contract.findUnique({ where: { id } });
  if (!c) return null;
  const t = (c.terms ?? {}) as { customerName?: string; eventDate?: string };
  const bytes = await renderContractPdf({ status: c.status, body: c.body as unknown as ContractSection[], contentHash: c.contentHash, templateVersion: c.templateVersion, signedAt: c.signedAt, signerName: c.signerName, signature: c.signature, signerIp: c.signerIp });
  const slug = (t.customerName ?? 'dogovor').normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '_').replace(/^_|_$/g, '').slice(0, 40) || 'dogovor';
  return { bytes, filename: `Dogovor_${slug}${t.eventDate ? '_' + t.eventDate : ''}.pdf` };
}
