'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Logo } from '@/components/Chrome';
import { SignaturePad } from './SignaturePad';
import type { ContractSection, ContractTerms } from '@/lib/contract';

type View = { status: string; body: ContractSection[]; terms: ContractTerms; signedAt: string | null; signerName: string | null; signature: string | null; hash: string };

const when = (iso: string) => new Date(iso).toLocaleString('ru-RU', { dateStyle: 'long', timeStyle: 'short' });
const money = (n: number) => `${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} ₸`;
const time = (iso: string) => new Date(iso).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });

/** Договор для клиента: читает и подписывает. После подписания ссылка закрывается. */
export function ContractSign({ linkId, contract, expiresAt }: { linkId: string; contract: View; expiresAt: string }) {
  const router = useRouter();
  const [name, setName] = useState(contract.terms.customerName);
  const [agree, setAgree] = useState(false);
  const [signature, setSignature] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const signed = contract.status === 'signed';

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!signature) return setError('Нарисуйте подпись в рамке');
    setBusy(true);
    try {
      const res = await fetch('/api/sign', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ linkId, name, agree, signature }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Не удалось подписать');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось подписать. Попробуйте ещё раз.');
    } finally { setBusy(false); }
  }

  return (
    <main className="wrap contract" style={{ maxWidth: 820, padding: '32px 20px 60px' }}>
      <div className="no-print"><Logo /></div>
      <article className="panel" style={{ marginTop: 20 }}>
        <div className="c-head">
          <h1>Договор на организацию банкета</h1>
          <span className={`c-chip${signed ? ' ok' : ''}`}>{signed ? 'Подписан' : 'Ждёт подписи'}</span>
        </div>
        <dl className="c-facts">
          <div><dt>Дата</dt><dd>{contract.terms.eventDate.split('-').reverse().join('.')}</dd></div>
          <div><dt>Зал</dt><dd>{contract.terms.hallName}</dd></div>
          <div><dt>Гостей</dt><dd>{contract.terms.guests}</dd></div>
          <div><dt>Итого</dt><dd>{money(contract.terms.total)}</dd></div>
        </dl>
        {contract.terms.paymentTerms && <p className="c-pay"><b>Оплата.</b> {contract.terms.paymentTerms}</p>}
        {!signed && <p className="muted small no-print">Персональная ссылка, доступна до {time(expiresAt)}. Прочитайте договор и подпишите внизу.</p>}
        {contract.body.map((s) => (
          <section key={s.h}>
            <h2>{s.h}</h2>
            {s.p.map((t, i) => <p key={i}>{t}</p>)}
          </section>
        ))}

        {signed ? (
          <section className="signed-box">
            <h2>Договор подписан</h2>
            <p>Заказчик: <b>{contract.signerName}</b></p>
            {contract.signedAt && <p>Дата и время: {when(contract.signedAt)}</p>}
            {contract.signature && <img src={contract.signature} alt="Подпись заказчика" className="sig-img" />}
            <p className="muted small">Контрольная сумма текста: {contract.hash.slice(0, 16)}…</p>
            <button className="btn btn-chip no-print" onClick={() => window.print()}>Распечатать / сохранить в PDF</button>
            <p className="muted small no-print">Ссылка закрыта. Копию договора можно сохранить сейчас: повторно эта страница не откроется.</p>
          </section>
        ) : (
          <form onSubmit={submit} className="sign-form no-print">
            <label className="field-label">ФИО полностью
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} required minLength={3} maxLength={120} autoComplete="name" />
            </label>
            <div className="field-label">Подпись
              <SignaturePad onChange={setSignature} />
            </div>
            <label className="check">
              <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} required />
              <span>Я прочитал(а) договор и Правила проведения мероприятий, согласен(на) с условиями и подписываю договор. Персональные данные обрабатываются по <a href="/rules/privacy" target="_blank" rel="noopener">Политике конфиденциальности</a>.</span>
            </label>
            {error && <div className="err" role="alert">{error}</div>}
            <button className="btn" disabled={busy || !agree || !signature}>{busy ? 'Подписываем…' : 'Подписать договор'}</button>
          </form>
        )}
      </article>
    </main>
  );
}
