import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Logo } from '@/components/Chrome';
import { LeadActions } from '@/components/admin/LeadActions';
import { DeleteLead } from '@/components/admin/DeleteLead';
import { LeadTools } from '@/components/admin/LeadTools';
import { LEAD_STATUS } from '@/server/leadform';
import { db } from '@/server/db';
import { getCatalog } from '@/server/catalog';
import { contractsEnabled, isAdmin } from '@/server/admin';
import { fmt } from '@/lib/pricing';
import { LeadOffers } from '@/components/admin/LeadOffers';
import { getRecData } from '@/server/recommendations';
import { isPersona, recommend } from '@/lib/recommend';
import { cleanPicks, picksSummary } from '@/lib/picks';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Заявка — Royal Rose', robots: { index: false, follow: false } };

export default async function LeadPage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) notFound();
  const { id } = await params;
  const [lead, cat, contracts] = await Promise.all([
    db.lead.findUnique({ where: { id } }),
    getCatalog({ all: true }),
    db.contract.findMany({ where: { leadId: id }, orderBy: { createdAt: 'desc' }, select: { id: true, status: true, createdAt: true } }),
  ]);
  if (!lead) notFound();
  const setDto = cat.sets.find((s) => s.id === lead.setId);
  const menuLines = picksSummary(setDto, cleanPicks(setDto, (lead.picks ?? {}) as Record<string, unknown>));
  const live = await getCatalog();
  const rec = await getRecData(lead.eventId);
  const persona = isPersona(lead.persona) ? lead.persona : null;
  const offers = recommend({ catalog: live, sel: { ev: lead.eventId, guests: lead.guests, hall: lead.hall || undefined, set: lead.setId, addons: lead.addonIds, dishes: lead.dishIds }, priors: rec.priors, stats: rec.stats, persona, max: 4 });
  const eventName = cat.events.find((e) => e.id === lead.eventId)?.name ?? lead.eventId;

  return (
    <main className="wrap" style={{ maxWidth: 900, padding: '32px 20px 60px', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Logo />
      <Link href="/admin">← Все заявки</Link>
      <section className="panel">
        <h1>{lead.name}</h1>
        <ul className="adm-facts">
          <li><span>Телефон</span><b>{lead.phone}</b></li>
          <li><span>Мероприятие</span><b>{eventName}{lead.eventNote ? ` (${lead.eventNote})` : ''}</b></li>
          <li><span>Где удобно общаться</span><b>{(lead.contactVia ?? 'whatsapp').split(',').map((v) => ({ whatsapp: 'WhatsApp', telegram: 'Telegram', viber: 'Viber', call: 'Только звонки' } as Record<string, string>)[v] ?? v).join(', ')}</b></li>
          <li><span>Гостей</span><b>{lead.guests}</b></li>
          <li><span>Меню</span><b>{setDto?.name ?? lead.setId}</b></li>
          {menuLines.map((l) => <li key={l}><span>Выбор клиента</span><b>{l}</b></li>)}
          <li><span>Итого по расчёту</span><b>{fmt(lead.total)}</b></li>
          <li><span>Статус</span><b>{LEAD_STATUS[lead.status] ?? lead.status}</b></li>
          {lead.crmStage && <li><span>Этап в amoCRM</span><b>{lead.crmStage}</b></li>}
          <li><span>Подана</span><b>{lead.createdAt.toLocaleString('ru-RU', { dateStyle: 'long', timeStyle: 'short' })}</b></li>
          <li><span>Согласие на данные</span><b>{lead.consentAt ? `${lead.consentAt.toLocaleDateString('ru-RU')} (версия ${lead.consentVersion})` : 'не зафиксировано'}</b></li>
        </ul>
      </section>
      <LeadOffers leadId={lead.id} persona={persona} offers={offers.map((o) => ({ key: o.key, label: o.label, hint: o.hint, amount: o.amount, reason: o.reason }))} />
      <LeadActions leadId={lead.id} phone={lead.phone} status={lead.status} />
      {lead.status === 'archived' && <section className="panel"><h2 style={{ fontSize: 20, fontWeight: 800 }}>Заявка в архиве</h2><p className="muted small">Удалить заявку навсегда можно только отсюда, из архива.</p><DeleteLead leadId={lead.id} /></section>}
      <LeadTools
        leadId={lead.id}
        phone={lead.phone}
        contractsEnabled={contractsEnabled()}
        halls={cat.halls.filter((h) => h.capacity).map((h) => ({ id: h.id, name: h.name }))}
        sets={cat.sets.map((s) => ({ id: s.id, name: s.name, price: s.pricePerGuest }))}
        addons={cat.addons.map((a) => ({ id: a.id, name: a.name, price: a.price }))}
        initial={{ customerName: lead.name, eventName, guests: lead.guests, hallId: lead.hall || cat.halls.find((h) => h.capacity)?.id || '', setId: lead.setId, addonIds: lead.addonIds, total: lead.total }}
        contracts={contracts.map((c) => ({ id: c.id, status: c.status, createdAt: c.createdAt.toISOString() }))}
      />
    </main>
  );
}
