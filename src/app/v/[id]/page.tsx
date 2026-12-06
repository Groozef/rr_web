import type { Metadata } from 'next';
import { Logo } from '@/components/Chrome';
import { CartSnapshot } from '@/components/linkview/CartSnapshot';
import { ContractSign } from '@/components/linkview/ContractSign';
import { FormWizard } from '@/components/linkview/FormWizard';
import { db } from '@/server/db';
import { authorizeView } from '@/server/links';
import { leadToSelection, LOCKED } from '@/server/leadform';
import type { ContractSection, ContractTerms } from '@/lib/contract';
import type { Selection } from '@/lib/types';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Royal Rose', robots: { index: false, follow: false }, referrer: 'no-referrer' };

function Denied({ expired }: { expired: boolean }) {
  return (
    <main className="wrap" style={{ maxWidth: 560, padding: '48px 20px' }}>
      <Logo />
      <section className="panel" style={{ marginTop: 24 }}>
        <h1>{expired ? 'Срок ссылки истёк' : 'Нет доступа'}</h1>
        <p className="muted" style={{ lineHeight: 1.6 }}>
          {expired ? 'Срок ссылки закончился. Попросите менеджера отправить новую.' : 'Эта страница открывается только на устройстве, где вы нажали «Открыть» по одноразовой ссылке. Попросите менеджера отправить новую ссылку.'}
        </p>
      </section>
    </main>
  );
}

export default async function View({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const auth = await authorizeView(id);
  if ('error' in auth) return <Denied expired={auth.error === 'expired'} />;
  const { link } = auth;

  if (link.kind === 'cart') {
    return <CartSnapshot selection={link.payload as unknown as Selection} expiresAt={link.expiresAt.toISOString()} />;
  }
  if (link.kind === 'form') {
    const leadId = link.payload && typeof link.payload === 'object' ? (link.payload as { leadId?: string }).leadId : undefined;
    const lead = leadId ? await db.lead.findUnique({ where: { id: leadId } }) : null;
    if (!lead) return <Denied expired={false} />;
    return (
      <FormWizard
        mode="client" linkId={id} initial={leadToSelection(lead)} contact={{ name: lead.name, phone: lead.phone }}
        via={lead.contactVia ?? 'whatsapp'} locked={LOCKED.has(lead.status)} expiresAt={link.expiresAt.toISOString()}
      />
    );
  }
  if (link.kind === 'contract' && link.contractId) {
    const c = await db.contract.findUnique({ where: { id: link.contractId } });
    if (!c) return <Denied expired={false} />;
    return (
      <ContractSign
        linkId={id}
        expiresAt={link.expiresAt.toISOString()}
        contract={{
          status: c.status,
          body: c.body as unknown as ContractSection[],
          terms: c.terms as unknown as ContractTerms,
          signedAt: c.signedAt?.toISOString() ?? null,
          signerName: c.signerName,
          signature: c.signature,
          hash: c.contentHash,
        }}
      />
    );
  }
  return <Denied expired={false} />;
}
