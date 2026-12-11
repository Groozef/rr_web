import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Logo } from '@/components/Chrome';
import { ContractLinkButton } from '@/components/admin/LeadTools';
import { PrintButton } from '@/components/admin/PrintButton';
import { PaymentBox } from '@/components/admin/PaymentBox';
import { db } from '@/server/db';
import { contractsEnabled, isAdmin } from '@/server/admin';
import type { ContractSection } from '@/lib/contract';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Договор — Royal Rose', robots: { index: false, follow: false } };

const STATUS: Record<string, string> = { draft: 'черновик', sent: 'отправлен клиенту', signed: 'подписан', void: 'аннулирован' };

export default async function ContractPage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) notFound();
  const { id } = await params;
  const c = await db.contract.findUnique({ where: { id } });
  if (!c) notFound();
  const body = c.body as unknown as ContractSection[];
  const pays = await db.payment.findMany({ where: { contractId: id }, orderBy: { createdAt: 'asc' } });

  return (
    <main className="wrap contract" style={{ maxWidth: 860, padding: '32px 20px 60px', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="no-print"><Logo /></div>
      <div className="no-print"><Link href={c.leadId ? `/admin/leads/${c.leadId}` : '/admin'}>← Назад</Link></div>
      <section className="panel">
        <div className="row-between no-print" style={{ alignItems: 'center' }}>
          <h1>Договор <span className={`adm-status s-${c.status}`}>{STATUS[c.status]}</span></h1>
          <div className="btn-row" style={{ gap: 8 }}><a className="btn btn-chip" href={`/api/admin/contracts/${c.id}/pdf`}>Скачать PDF</a><PrintButton /></div>
        </div>
        {body.map((s) => (
          <section key={s.h}>
            <h2>{s.h}</h2>
            {s.p.map((t, i) => <p key={i}>{t}</p>)}
          </section>
        ))}
        {c.status === 'signed' && (
          <section className="signed-box">
            <h2>Подписано заказчиком</h2>
            <p>{c.signerName}, {c.signedAt?.toLocaleString('ru-RU', { dateStyle: 'long', timeStyle: 'short' })}</p>
            {c.signature && <img src={c.signature} alt="Подпись" className="sig-img" />}
            <ul className="adm-facts">
              <li><span>IP</span><b>{c.signerIp}</b></li>
              <li><span>Устройство</span><b style={{ fontWeight: 500, wordBreak: 'break-all' }}>{c.signerUa}</b></li>
              <li><span>Версия шаблона</span><b>{c.templateVersion}</b></li>
              <li><span>SHA-256 текста</span><b style={{ fontWeight: 500, wordBreak: 'break-all' }}>{c.contentHash}</b></li>
            </ul>
          </section>
        )}
      </section>
      <PaymentBox contractId={c.id} disabled={c.status === 'void'} payments={pays.map((p) => ({ id: p.id, amount: p.amount, method: p.method, note: p.note, receiptUrl: p.receiptUrl, actor: p.actor, at: p.createdAt.toISOString() }))} />
      {(c.status === 'draft' || c.status === 'sent') && contractsEnabled() && (
        <section className="panel no-print">
          <h2 style={{ fontSize: 20, fontWeight: 800 }}>Отправить клиенту на подпись</h2>
          <p className="muted small">Ссылка одноразовая, действует час. Новая ссылка гасит предыдущую.</p>
          <ContractLinkButton id={c.id} />
        </section>
      )}
    </main>
  );
}
