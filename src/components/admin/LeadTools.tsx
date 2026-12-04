'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { IssuedLink } from './AdminBits';
import { fmt } from '@/lib/pricing';

type Opt = { id: string; name: string };
export type LeadToolsProps = {
  leadId: string;
  phone: string;
  contractsEnabled: boolean;
  halls: Opt[];
  sets: (Opt & { price: number })[];
  addons: (Opt & { price: number })[];
  initial: { customerName: string; eventName: string; guests: number; hallId: string; setId: string; addonIds: string[]; total: number };
  contracts: { id: string; status: string; createdAt: string }[];
};

const STATUS: Record<string, string> = { draft: 'черновик', sent: 'отправлен клиенту', signed: 'подписан', void: 'аннулирован' };

export function LeadTools(p: LeadToolsProps) {
  const router = useRouter();
  const [link, setLink] = useState<{ url: string; ttl: number; text: string } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({
    customerName: p.initial.customerName, customerIin: '', eventDate: '', hallId: p.initial.hallId, setId: p.initial.setId,
    guests: String(p.initial.guests), addonIds: p.initial.addonIds, total: String(p.initial.total),
    paymentTerms: '', specialTerms: '',
  });
  const set = (k: keyof typeof f, v: string | string[]) => setF((s) => ({ ...s, [k]: v }));

  async function post(url: string, body?: unknown) {
    setBusy(true); setError('');
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { setError(data.error ?? 'Ошибка'); return null; }
    return data;
  }

  const cartLink = async () => {
    const d = await post(`/api/admin/leads/${p.leadId}/link`);
    if (d) setLink({ url: d.url, ttl: d.ttlMinutes, text: 'Ваш расчёт банкета (ссылка действует 1 час, откроется один раз):' });
  };
  const signLink = async (id: string) => {
    const d = await post(`/api/admin/contracts/${id}/link`);
    if (d) { setLink({ url: d.url, ttl: d.ttlMinutes, text: 'Ваш договор на банкет (ссылка действует 1 час, откроется один раз):' }); router.refresh(); }
  };
  const createContract = async (e: React.FormEvent) => {
    e.preventDefault();
    const d = await post('/api/admin/contracts', {
      leadId: p.leadId, customerName: f.customerName, customerIin: f.customerIin, customerPhone: p.phone, eventName: p.initial.eventName,
      eventDate: f.eventDate, hallId: f.hallId, setId: f.setId, guests: Number(f.guests), addonIds: f.addonIds, total: Number(f.total),
      paymentTerms: f.paymentTerms, specialTerms: f.specialTerms,
    });
    if (d) router.push(`/admin/contracts/${d.id}`);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <section className="panel">
        <h2 style={{ fontSize: 20, fontWeight: 800 }}>Расчёт клиента</h2>
        <p className="muted small">Отправьте клиенту его расчёт одноразовой ссылкой (час), чтобы выбор не уходил по рукам.</p>
        <button className="btn btn-chip" disabled={busy} onClick={cartLink}>Создать ссылку на расчёт</button>
      </section>

      <section className="panel">
        <h2 style={{ fontSize: 20, fontWeight: 800 }}>Договоры</h2>
        {p.contracts.length === 0 ? <p className="muted small">Договоров по этой заявке пока нет.</p> : (
          <ul className="adm-list">
            {p.contracts.map((c) => (
              <li key={c.id}>
                <Link href={`/admin/contracts/${c.id}`}>Договор от {new Date(c.createdAt).toLocaleDateString('ru-RU')}</Link>
                <span className={`adm-status s-${c.status}`}>{STATUS[c.status] ?? c.status}</span>
                {(c.status === 'draft' || c.status === 'sent') && p.contractsEnabled && (
                  <button className="btn btn-chip btn-sm" disabled={busy} onClick={() => signLink(c.id)}>Ссылка на подписание (1 час)</button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {link && <IssuedLink url={link.url} ttl={link.ttl} phone={p.phone} text={link.text} />}
      {error && <div className="err" role="alert">{error}</div>}

      <form className="panel" onSubmit={createContract}>
        <h2 style={{ fontSize: 20, fontWeight: 800 }}>Новый договор</h2>
        {!p.contractsEnabled && <p className="adm-warn">Договоры выключены: задайте CONTRACTS_ENABLED=1 после проверки шаблона юристом.</p>}
        <div className="adm-grid">
          <label className="field-label">ФИО заказчика полностью<input className="input" value={f.customerName} onChange={(e) => set('customerName', e.target.value)} required minLength={3} /></label>
          <label className="field-label">ИИН (по желанию)<input className="input" value={f.customerIin} onChange={(e) => set('customerIin', e.target.value)} inputMode="numeric" maxLength={12} /></label>
          <label className="field-label">Дата мероприятия<input className="input" type="date" value={f.eventDate} onChange={(e) => set('eventDate', e.target.value)} required /></label>
          <label className="field-label">Гостей<input className="input" inputMode="numeric" value={f.guests} onChange={(e) => set('guests', e.target.value.replace(/\D/g, ''))} required /></label>
          <label className="field-label">Зал
            <select className="input" value={f.hallId} onChange={(e) => set('hallId', e.target.value)}>{p.halls.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}</select>
          </label>
          <label className="field-label">Меню
            <select className="input" value={f.setId} onChange={(e) => set('setId', e.target.value)}>{p.sets.map((s) => <option key={s.id} value={s.id}>{s.name} · {fmt(s.price)}</option>)}</select>
          </label>
          <label className="field-label">Итоговая сумма, ₸<input className="input" inputMode="numeric" value={f.total} onChange={(e) => set('total', e.target.value.replace(/\D/g, ''))} required /></label>
        </div>
        <div className="field-label">Дополнительные услуги
          {p.addons.map((a) => (
            <label key={a.id} className="check">
              <input type="checkbox" checked={f.addonIds.includes(a.id)} onChange={(e) => set('addonIds', e.target.checked ? [...f.addonIds, a.id] : f.addonIds.filter((x) => x !== a.id))} />
              <span>{a.name}</span>
            </label>
          ))}
        </div>
        <label className="field-label">Условия оплаты (аванс и сроки, как договорились)
          <textarea className="input" rows={3} value={f.paymentTerms} onChange={(e) => set('paymentTerms', e.target.value)} required placeholder="Например: аванс 50% в течение 3 рабочих дней, остаток за 3 дня до мероприятия" />
        </label>
        <label className="field-label">Особые условия (по желанию)
          <textarea className="input" rows={3} value={f.specialTerms} onChange={(e) => set('specialTerms', e.target.value)} />
        </label>
        <button className="btn" disabled={busy || !p.contractsEnabled}>Создать договор</button>
      </form>
    </div>
  );
}

export function ContractLinkButton({ id }: { id: string }) {
  const [link, setLink] = useState<{ url: string; ttl: number } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <button className="btn" disabled={busy} onClick={async () => {
        setBusy(true); setError('');
        const res = await fetch(`/api/admin/contracts/${id}/link`, { method: 'POST' });
        const d = await res.json().catch(() => ({}));
        setBusy(false);
        if (!res.ok) return setError(d.error ?? 'Ошибка');
        setLink({ url: d.url, ttl: d.ttlMinutes });
        router.refresh();
      }}>Ссылка на подписание (1 час)</button>
      {error && <div className="err" role="alert">{error}</div>}
      {link && <IssuedLink url={link.url} ttl={link.ttl} text="Ваш договор на банкет (ссылка действует 1 час, откроется один раз):" />}
    </div>
  );
}
