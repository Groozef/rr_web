'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { prepaymentAmount } from '@/lib/prepayment';
import { Header } from '@/components/Chrome';
import { DatePicker } from '@/components/DatePicker';
import { T } from '@/components/ctx';
import { useCart } from '@/modules/configurator/store';
import { AddonToggles, CartPanel } from '@/modules/configurator/CartPanel';
import { CONFIG } from '@/lib/config';
import { fmt } from '@/lib/pricing';

type Done = { kind: 'wa' | 'book'; waUrl: string; leadId: string; total: number };

/** Оформление: корзина уже собрана на сайте, здесь правим сводку, выбираем дату и оставляем контакты. */
export function Checkout() {
  const { sel, result: r, update, shareUrl } = useCart();
  const formRef = useRef<HTMLFormElement>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<Done | null>(null);
  const [copied, setCopied] = useState(false);

  async function send(kind: Done['kind']) {
    setError('');
    if (!sel.ev) return setError('Выберите мероприятие в сводке слева');
    if (!formRef.current?.reportValidity()) return;
    setBusy(true);
    try {
      const res = await fetch('/api/leads', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, selection: sel, source: kind === 'wa' ? 'calc-wa' : 'calc-book' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Ошибка');
      setDone({ kind, waUrl: data.waUrl, leadId: data.id, total: data.total });
      if (kind === 'wa') window.open(data.waUrl, '_blank', 'noopener');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось отправить. Попробуйте ещё раз.');
    } finally { setBusy(false); }
  }

  // Предоплата онлайн: показывается только когда включён флаг и подключён провайдер
  async function pay() {
    if (!done) return;
    setError(''); setBusy(true);
    try {
      const res = await fetch('/api/payments', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ leadId: done.leadId }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Не удалось создать платёж');
      window.location.href = data.paymentUrl;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось перейти к оплате');
      setBusy(false);
    }
  }

  async function copy() {
    try { await navigator.clipboard.writeText(shareUrl()); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch {}
  }

  return (
    <div style={{ minHeight: '100vh' }}>
      <Header cta={false} />
      <main className="wrap k-main">
        <div className="k-left">
          <section className="panel">
            <h1><T ru="Оформление тоя" kk="Тойды рәсімдеу" /></h1>
            <p className="muted small">Всё, что вы выбрали на сайте, уже здесь. Можно поправить сводку, допы и дату.</p>
            <CartPanel variant="summary" />
          </section>

          <section className="panel">
            <h2 style={{ fontSize: 22, fontWeight: 800 }}>Допы и блюда</h2>
            <AddonToggles />
          </section>

          <section className="panel">
            <h2 style={{ fontSize: 22, fontWeight: 800 }}><T ru="Желаемая дата" kk="Қалаған күн" /></h2>
            <DatePicker value={sel.date} guests={sel.guests} onChange={(d) => update({ date: d })} />
          </section>
        </div>

        <aside className="k-aside" aria-label="Контакты и бронь">
          <div className="k" style={{ fontSize: 13, fontWeight: 600 }}>ВАШ РАСЧЁТ</div>
          <div className="total"><span style={{ fontWeight: 600 }}>Итого ≈</span><b>{fmt(r.total)}</b></div>
          <div className="note">Ориентировочно. Цены допов и блюд — демо.</div>

          {done ? (
            <div role="status" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <b>Заявка принята ✓</b>
              <span className="k" style={{ fontSize: 14 }}>
                {done.kind === 'book' ? 'Менеджер свяжется с вами и подтвердит дату.' : 'Расчёт отправлен. Если WhatsApp не открылся, нажмите кнопку.'}
              </span>
              <a className="btn btn-white" href={done.waUrl} target="_blank" rel="noopener">Открыть WhatsApp</a>
              {CONFIG.paymentsEnabled && (
                <button className="btn btn-dark2" disabled={busy} onClick={pay}>
                  Внести предоплату ≈ {fmt(prepaymentAmount(done.total))}
                </button>
              )}
              {error && <div className="err" style={{ color: '#ffb4ab' }} role="alert">{error}</div>}
            </div>
          ) : (
            <form ref={formRef} onSubmit={(e) => e.preventDefault()} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <label className="field-label k">Имя
                <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Как к вам обращаться" required autoComplete="name" />
              </label>
              <label className="field-label k">WhatsApp
                <input className="input" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+7 7__ ___ __ __" required autoComplete="tel" />
              </label>
              {error && <div className="err" style={{ color: '#ffb4ab' }} role="alert">{error}</div>}
              <p className="note">Отправляя заявку, вы соглашаетесь с <Link href="/legal/privacy" target="_blank" style={{ textDecoration: 'underline' }}>политикой конфиденциальности</Link>.</p>
              <button type="button" className="btn btn-white" disabled={busy} onClick={() => send('wa')}>{busy ? 'Отправляем…' : 'Получить расчёт в WhatsApp'}</button>
              <button type="button" className="btn btn-dark2" disabled={busy} onClick={() => send('book')}>Забронировать</button>
            </form>
          )}
          <button className="btn btn-dark2" onClick={copy}>{copied ? 'Ссылка скопирована ✓' : 'Скопировать ссылку на расчёт'}</button>
          <div className="note">{CONFIG.paymentNote} Дату подтверждает менеджер.</div>
        </aside>
      </main>
    </div>
  );
}
