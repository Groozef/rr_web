'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Header } from '@/components/Chrome';
import { Turnstile } from '@/components/Turnstile';
import { T, useLang, useTr } from '@/components/ctx';
import { useCart } from '@/modules/configurator/store';
import { AddonToggles, CartPanel } from '@/modules/configurator/CartPanel';
import { createShareLink } from '@/modules/configurator/share';
import { CONSENT_TEXT } from '@/lib/consent';
import { fmt } from '@/lib/pricing';

type Done = { kind: 'wa' | 'book'; waUrl: string };

/** Оформление: корзина уже собрана на сайте, здесь правим сводку и оставляем контакты. Дату обсуждает менеджер на консультации. */
export function Checkout() {
  const { sel, result: r } = useCart();
  const { lang } = useLang();
  const tr = useTr();
  const formRef = useRef<HTMLFormElement>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState(''); // поле-ловушка для ботов
  const [formToken, setFormToken] = useState('');
  const [turnstile, setTurnstile] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<Done | null>(null);
  const [shareInfo, setShareInfo] = useState('');
  const onTurnstile = useCallback((t: string) => setTurnstile(t), []);

  // Подписанный токен формы: сервер принимает заявку не раньше чем через пару секунд после открытия формы
  useEffect(() => {
    fetch('/api/form-token').then((x) => x.json()).then((d) => setFormToken(d.token ?? '')).catch(() => {});
  }, []);

  async function send(kind: Done['kind']) {
    setError('');
    if (!sel.ev) return setError(tr('Выберите мероприятие в сводке слева'));
    if (!formRef.current?.reportValidity()) return;
    setBusy(true);
    try {
      const res = await fetch('/api/leads', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, selection: sel, source: kind === 'wa' ? 'calc-wa' : 'calc-book', consent, website, formToken, turnstile }),
      });
      const data = await res.json();
      if (!res.ok) {
        fetch('/api/form-token').then((x) => x.json()).then((d) => setFormToken(d.token ?? '')).catch(() => {}); // токен одноразовый
        throw new Error(data.error ?? 'Ошибка');
      }
      setDone({ kind, waUrl: data.waUrl });
      if (kind === 'wa') window.open(data.waUrl, '_blank', 'noopener');
    } catch (e) {
      setError(e instanceof Error ? e.message : tr('Не удалось отправить. Попробуйте ещё раз.'));
    } finally { setBusy(false); }
  }

  async function share() {
    setShareInfo('');
    try {
      const { url, ttlMinutes } = await createShareLink(sel);
      try { await navigator.clipboard.writeText(url); } catch {}
      setShareInfo(tr('Ссылка скопирована. Она одноразовая и действует {n} минут: откроется только у первого, кто её откроет.', { n: ttlMinutes }));
    } catch (e) {
      setShareInfo(e instanceof Error ? e.message : 'Не удалось создать ссылку');
    }
  }

  return (
    <div style={{ minHeight: '100vh' }}>
      <Header cta={false} />
      <main className="wrap k-main">
        <div className="k-left">
          <section className="panel">
            <h1><T ru="Оформление банкета" kk="Банкетті рәсімдеу" /></h1>
            <p className="muted small"><T ru="Всё, что вы выбрали на сайте, уже здесь. Можно поправить сводку и допы. Дату и детали менеджер обсудит с вами на консультации." /></p>
            <CartPanel variant="summary" />
          </section>

          <section className="panel">
            <h2 style={{ fontSize: 22, fontWeight: 800 }}><T ru="Дополнительные услуги" /></h2>
            <AddonToggles />
          </section>
        </div>

        <aside className="k-aside" aria-label="Контакты и заявка">
          <div className="k" style={{ fontSize: 13, fontWeight: 600 }}><T ru="ВАШ РАСЧЁТ" /></div>
          <div className="total"><span style={{ fontWeight: 600 }}><T ru="Итого ≈" /></span><b>{fmt(r.total)}</b></div>
          <div className="note"><T ru="Ориентировочно. Окончательную стоимость и условия подтверждает менеджер." /></div>

          {done ? (
            <div role="status" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <b><T ru="Заявка принята ✓" /></b>
              <span className="k" style={{ fontSize: 14 }}>
                {done.kind === 'book' ? tr('Менеджер свяжется с вами, обсудит дату и условия.') : tr('Расчёт отправлен. Если WhatsApp не открылся, нажмите кнопку.')}
              </span>
              <a className="btn btn-white" href={done.waUrl} target="_blank" rel="noopener"><T ru="Открыть WhatsApp" /></a>
            </div>
          ) : (
            <form ref={formRef} onSubmit={(e) => e.preventDefault()} style={{ display: 'flex', flexDirection: 'column', gap: 10 }} noValidate={false}>
              <label className="field-label k"><T ru="Имя" />
                <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder={tr('Как к вам обращаться')} required minLength={2} maxLength={60} autoComplete="name" />
              </label>
              <label className="field-label k">WhatsApp
                <input className="input" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+7 7__ ___ __ __" required autoComplete="tel" />
              </label>
              {/* Ловушка: человек поля не видит, бот заполняет */}
              <div className="hp" aria-hidden="true">
                <label>Website<input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} /></label>
              </div>
              <label className="check on-dark">
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} required />
                <span>{CONSENT_TEXT[lang]} <Link href="/rules/privacy" target="_blank" style={{ textDecoration: 'underline' }}><T ru="Политика конфиденциальности" /></Link></span>
              </label>
              <Turnstile onToken={onTurnstile} />
              {error && <div className="err" style={{ color: '#ffb4ab' }} role="alert">{error}</div>}
              <button type="button" className="btn btn-white" disabled={busy || !consent} onClick={() => send('wa')}>{busy ? tr('Отправляем…') : tr('Получить расчёт в WhatsApp')}</button>
              <button type="button" className="btn btn-dark2" disabled={busy || !consent} onClick={() => send('book')}>{tr('Оставить заявку')}</button>
            </form>
          )}
          <button className="btn btn-dark2" onClick={share}>{tr('Скопировать одноразовую ссылку на расчёт')}</button>
          {shareInfo && <div className="note" role="status">{shareInfo}</div>}
        </aside>
      </main>
    </div>
  );
}
