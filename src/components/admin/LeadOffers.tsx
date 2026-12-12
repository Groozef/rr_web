'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { PERSONAS, type Persona } from '@/lib/recommend';

export type OfferRow = { key: string; label: string; hint: string; amount: number; reason: string };
const money = (n: number) => n.toLocaleString('ru-RU').replace(/\s/g, ' ') + ' ₸';

/** «Что предложить клиенту»: портрет от менеджера и подсказки с причиной. */
export function LeadOffers({ leadId, persona, offers }: { leadId: string; persona: Persona | null; offers: OfferRow[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function set(p: Persona | null) {
    setBusy(true);
    await fetch(`/api/admin/leads/${leadId}/persona`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ persona: p }) });
    setBusy(false);
    router.refresh();
  }
  return (
    <section className="panel">
      <h2 style={{ fontSize: 20, fontWeight: 800 }}>Что предложить клиенту</h2>
      <p className="muted small" style={{ marginTop: 4 }}>Выберите, какой это клиент, и подсказки пересчитаются.</p>
      <div className="chips" style={{ margin: '8px 0 12px' }}>
        {PERSONAS.map((p) => (
          <button key={p.id} type="button" className="chip" aria-pressed={persona === p.id} disabled={busy} title={p.hint} onClick={() => set(persona === p.id ? null : p.id)}>{p.label}</button>
        ))}
      </div>
      {persona && <p className="muted small" style={{ marginTop: 0 }}>{PERSONAS.find((p) => p.id === persona)?.hint}</p>}
      {offers.length ? (
        <ol className="pay-list" style={{ listStyle: 'decimal inside' }}>
          {offers.map((o) => (
            <li key={o.key} style={{ display: 'block' }}>
              <b>{o.label}</b> · +{money(o.amount)} <span className="muted small">({o.hint})</span>
              <div className="muted small">Почему: {o.reason}</div>
            </li>
          ))}
        </ol>
      ) : <p className="muted">Подходящих предложений нет: клиент уже выбрал всё основное.</p>}
    </section>
  );
}
