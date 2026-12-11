'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ImageField } from './ImageField';
import { PAY_METHODS, payMethodLabel } from '@/lib/payment';

export type PaymentRow = { id: string; amount: number; method: string; note: string | null; receiptUrl: string | null; actor: string | null; at: string };

const money = (n: number) => n.toLocaleString('ru-RU').replace(/\s/g, ' ') + ' ₸';

/** «Предоплата получена»: сумма, способ, чек по желанию. Список внесённых платежей и итог. */
export function PaymentBox({ contractId, payments, disabled }: { contractId: string; payments: PaymentRow[]; disabled?: boolean }) {
  const router = useRouter();
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<string>('kaspi');
  const [note, setNote] = useState('');
  const [receipt, setReceipt] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const total = payments.reduce((s, p) => s + p.amount, 0);

  async function call(body: unknown) {
    setBusy(true); setErr('');
    const res = await fetch('/api/admin/payments', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    setBusy(false);
    if (!res.ok) { setErr((await res.json().catch(() => ({}))).error ?? 'Ошибка'); return false; }
    router.refresh();
    return true;
  }

  return (
    <section className="panel no-print">
      <div className="row-between" style={{ alignItems: 'baseline' }}>
        <h2 style={{ fontSize: 20, fontWeight: 800 }}>Предоплата</h2>
        <b>{payments.length ? `Получено: ${money(total)}` : 'Пока не вносили'}</b>
      </div>
      {payments.length > 0 && (
        <ul className="pay-list">
          {payments.map((p) => (
            <li key={p.id}>
              <div><b>{money(p.amount)}</b> · {payMethodLabel(p.method)}{p.note ? ` · ${p.note}` : ''}
                <div className="muted small">{new Date(p.at).toLocaleString('ru-RU', { dateStyle: 'medium', timeStyle: 'short' })}{p.actor ? ` · ${p.actor}` : ''}</div>
              </div>
              {p.receiptUrl && <a href={p.receiptUrl} target="_blank" rel="noopener"><img src={p.receiptUrl} alt="Чек" className="pay-receipt" /></a>}
              <button type="button" className="btn btn-chip btn-sm" disabled={busy} onClick={() => { if (window.confirm('Удалить этот платёж?')) call({ action: 'delete', id: p.id }); }}>Удалить</button>
            </li>
          ))}
        </ul>
      )}
      {!disabled && (
        <div style={{ display: 'grid', gap: 10, marginTop: 12, maxWidth: 520 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <label className="field-label">Сумма, ₸<input className="input" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="1 500 000" /></label>
            <label className="field-label">Способ
              <select className="input" value={method} onChange={(e) => setMethod(e.target.value)}>{PAY_METHODS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            </label>
          </div>
          <label className="field-label">Комментарий (необязательно)<input className="input" value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} /></label>
          <div style={{ maxWidth: 220 }}><ImageField value={receipt} onChange={setReceipt} label="Фото чека (по желанию)" ratio="4 / 3" /></div>
          <div className="btn-row" style={{ gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <button className="btn" disabled={busy || !amount.trim()} onClick={async () => { if (await call({ contractId, data: { amount, method, note, receiptUrl: receipt } })) { setAmount(''); setNote(''); setReceipt(''); } }}>{busy ? '…' : 'Предоплата получена'}</button>
            {err && <span className="err" role="alert">{err}</span>}
          </div>
        </div>
      )}
    </section>
  );
}
