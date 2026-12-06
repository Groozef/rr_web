'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { IssuedLink } from './AdminBits';

const STATUS: [string, string][] = [
  ['new', 'Новая'], ['in_work', 'В работе'], ['form_sent', 'Анкета отправлена'], ['form_filled', 'Анкета заполнена'], ['confirmed', 'Подтверждена'], ['cancelled', 'Отменена'], ['archived', 'Архив'],
];

/** Воронка по заявке: анкета клиенту по ссылке или за клиента, статус. */
export function LeadActions({ leadId, phone, status }: { leadId: string; phone: string; status: string }) {
  const router = useRouter();
  const [link, setLink] = useState<{ url: string; hours: number } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function sendForm() {
    setBusy(true); setError('');
    const res = await fetch(`/api/admin/leads/${leadId}/form-link`, { method: 'POST' });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(data.error ?? 'Ошибка');
    setLink({ url: data.url, hours: data.ttlHours });
    router.refresh();
  }

  async function setStatus(next: string) {
    setBusy(true); setError('');
    const res = await fetch(`/api/admin/leads/${leadId}/status`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: next }) });
    setBusy(false);
    if (!res.ok) return setError((await res.json().catch(() => ({}))).error ?? 'Ошибка');
    router.refresh();
  }

  return (
    <section className="panel">
      <h2 style={{ fontSize: 20, fontWeight: 800 }}>Анкета и статус</h2>
      <p className="muted small">Анкета — блочная форма с блюдами. Клиент заполняет её сам по личной ссылке или вы заполняете вместе с ним на консультации.</p>
      <div className="btn-row" style={{ gap: 8 }}>
        <button className="btn" disabled={busy} onClick={sendForm}>Отправить анкету клиенту</button>
        <Link className="btn btn-chip" href={`/admin/leads/${leadId}/form`}>Заполнить за клиента</Link>
      </div>
      {link && <IssuedLink url={link.url} ttlHours={link.hours} phone={phone} text="Здравствуйте! Это Royal Rose. Заполните, пожалуйста, анкету банкета по личной ссылке:" />}
      <label className="field-label" style={{ maxWidth: 320 }}>Статус заявки
        <select className="input" value={status} disabled={busy} onChange={(e) => setStatus(e.target.value)}>
          {STATUS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </label>
      {error && <div className="err" role="alert">{error}</div>}
    </section>
  );
}
