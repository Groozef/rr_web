'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Header } from '@/components/Chrome';
import { Turnstile } from '@/components/Turnstile';
import { PhoneField } from '@/components/PhoneField';
import { StepEvent, StepExtras, StepMenu, StepperBar } from '@/components/booking/Steps';
import { T, useCatalog, useData, useEventName, useLang, useSite, useTr } from '@/components/ctx';
import { useCart } from '@/modules/configurator/store';
import { CONSENT_TEXT } from '@/lib/consent';
import { MAX_NOTES } from '@/lib/picks';
import { fmt } from '@/lib/pricing';
import type { Via } from '@/lib/phone';
import { waLink } from '@/lib/contact';

const TITLES = ['Мероприятие и гости', 'Меню', 'Дополнительно', 'Заявка'];

/**
 * Публичная заявка: тариф, зал и допы выбираются сразу (цена за гостя — то, ради чего приходят).
 * Блюда клиент выбирает позже, в анкете по временной ссылке от менеджера, или менеджер заполняет их с ним на консультации.
 */
export function Checkout({ home = false }: { home?: boolean } = {}) {
  const site = useSite();
  const cat = useCatalog();
  const cart = useCart();
  const { sel, result: r, update } = cart;
  const { lang } = useLang();
  const tr = useTr();
  const d = useData();
  const evName = useEventName();
  const formRef = useRef<HTMLFormElement>(null);
  const [step, setStep] = useState(0);
  const [seen, setSeen] = useState(0); // дальше всего открытый шаг
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [phoneOk, setPhoneOk] = useState(false);
  const [via, setVia] = useState<Via[]>(['whatsapp']);
  const [offline, setOffline] = useState(false);
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState(''); // поле-ловушка для ботов
  const [formToken, setFormToken] = useState('');
  const [turnstile, setTurnstile] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [waUrl, setWaUrl] = useState('');
  const onTurnstile = useCallback((t: string) => setTurnstile(t), []);
  const top = useRef<HTMLDivElement>(null);

  // Подписанный токен формы: сервер принимает заявку не раньше чем через пару секунд после открытия формы
  useEffect(() => {
    fetch('/api/form-token').then((x) => x.json()).then((x) => setFormToken(x.token ?? '')).catch(() => {});
  }, []);

  const go = (i: number) => {
    const n = Math.max(0, Math.min(TITLES.length - 1, i));
    setStep(n);
    setSeen((s) => Math.max(s, n));
    requestAnimationFrame(() => top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const status = [
    sel.ev ? `${evName(cat.events.find((e) => e.id === sel.ev)!)} · ${sel.guests}` : tr('не выбрано'),
    r.set ? `${r.set.name} · ${fmt(r.set.pricePerGuest)}` : '',
    r.lines.length ? tr('услуг: {n}', { n: r.lines.length }) : tr('по желанию'),
    fmt(r.total),
  ];

  async function send() {
    setError('');
    if (!sel.ev) { go(0); return setError(tr('Выберите мероприятие')); }
    if (!phoneOk) return setError(tr('Введите номер полностью'));
    if (!formRef.current?.reportValidity()) return;
    setBusy(true);
    try {
      const body = JSON.stringify({ name, phone, selection: sel, source: 'calc-book', consent, website, formToken, turnstile, contactVia: via.join(',') });
      const post = () => fetch('/api/leads', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
      // обрыв связи (не ответ сервера): одна повторная попытка, дубль сервер отсекает сам
      let res: Response;
      try { res = await post(); } catch { await new Promise((x) => setTimeout(x, 1200)); res = await post(); }
      const data = await res.json();
      if (!res.ok) {
        fetch('/api/form-token').then((x) => x.json()).then((x) => setFormToken(x.token ?? '')).catch(() => {}); // токен одноразовый
        throw new Error(data.error ?? 'Ошибка');
      }
      setWaUrl(data.waUrl);
    } catch (e) {
      // «Failed to fetch» — это обрыв связи, а не ошибка заявки: показываем понятный текст и запасной путь
      const net = e instanceof TypeError;
      setOffline(net);
      setError(net ? tr('Нет связи с сервером. Проверьте интернет и нажмите ещё раз или напишите нам в WhatsApp.') : e instanceof Error ? e.message : tr('Не удалось отправить. Попробуйте ещё раз.'));
    } finally { setBusy(false); }
  }

  const recap = [
    sel.ev ? [tr('Мероприятие'), evName(cat.events.find((e) => e.id === sel.ev)!)] : null,
    [tr('Гости'), tr('{n} гостей · {t} столов', { n: sel.guests, t: r.tables })],
    r.hall ? [tr('Зал'), d(r.hall.name)] : null,
    r.set ? [tr('Меню'), r.set.name] : null,
  ].filter(Boolean) as string[][];

  const api = { sel, r, update };

  return (
    <div style={{ minHeight: '100vh' }}>
      <Header cta={false} />
      <main className="wrap k-main">
        <div className="k-left">
          <div ref={top} className="wz-top" />
          <section className="panel wz-head">
            <h1>{home ? <T ru="Соберите свой банкет за минуту" kk="Банкетіңізді бір минутта жинаңыз" /> : <T ru="Оформление банкета" kk="Банкетті рәсімдеу" />}</h1>
            <p className="muted small"><T ru="Пройдите шаги: выбор сохраняется, к любому шагу можно вернуться. Блюда, дату и условия менеджер обсудит с вами на консультации." /></p>
            {home && <p className="small"><Link href="/about"><T ru="Сначала посмотреть меню, цены и залы →" kk="Алдымен мәзір, баға және залдарды көру →" /></Link></p>}
            <StepperBar titles={TITLES} status={status} step={step} seen={seen} go={go} />
          </section>

          <section className="panel wz-body" aria-live="polite">
            <div key={step} className="wz-fade">
              {step === 0 && <StepEvent {...api} />}
              {step === 1 && <StepMenu {...api} />}
              {step === 2 && <StepExtras {...api} />}

              {step === 3 && (
                <>
                  <div className="wz-note"><T ru="Менеджер свяжется с вами, обсудит дату и условия брони. Онлайн-оплаты на сайте нет." /></div>
                  {waUrl ? (
                    <div role="status" className="wz-done">
                      <b><T ru="Заявка принята ✓" /></b>
                      <span><T ru="Менеджер свяжется с вами, обсудит дату и условия." /></span>
                      <a className="btn" href={waUrl} target="_blank" rel="noopener"><T ru="Продолжить в WhatsApp" /></a>
                    </div>
                  ) : (
                    <form ref={formRef} onSubmit={(e) => e.preventDefault()} className="wz-form">
                      <label className="field-label"><T ru="Имя" />
                        <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder={tr('Как к вам обращаться')} required minLength={2} maxLength={60} autoComplete="name" />
                      </label>
                      <PhoneField onChange={(p, ok) => { setPhone(p); setPhoneOk(ok); }} via={via} onVia={setVia} />
                      <label className="field-label">
                        <span><T ru="Пожелания (необязательно)" /></span>
                        <textarea className="input" rows={3} maxLength={MAX_NOTES} value={sel.notes ?? ''} onChange={(e) => update({ notes: e.target.value })} placeholder={tr('Например: без острого, нужны блюда для детей')} />
                      </label>
                      {/* Ловушка: человек поля не видит, бот заполняет */}
                      <div className="hp" aria-hidden="true">
                        <label>Website<input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} /></label>
                      </div>
                      <label className="check">
                        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} required />
                        <span>{CONSENT_TEXT[lang]} <Link href="/rules/privacy" target="_blank" style={{ textDecoration: 'underline' }}><T ru="Политика конфиденциальности" /></Link></span>
                      </label>
                      <Turnstile onToken={onTurnstile} />
                      {error && <div className="err" role="alert">{error}</div>}
                      {offline && <a className="btn btn-chip" href={site.wa(`Здравствуйте! Хочу консультацию по банкету. Меня зовут ${name}.`)} target="_blank" rel="noopener"><T ru="Написать в WhatsApp вместо этого" /></a>}
                      <div className="btn-row">
                        <button type="button" className="btn" disabled={busy || !consent || !phoneOk} onClick={send}>{busy ? tr('Отправляем…') : tr('Оставить заявку')}</button>
                      </div>
                    </form>
                  )}
                </>
              )}

            </div>

            <div className="wz-nav">
              <button type="button" className="btn btn-chip" onClick={() => go(step - 1)} disabled={step === 0}>← <T ru="Назад" /></button>
              {step < TITLES.length - 1 && <button type="button" className="btn" onClick={() => go(step + 1)}><T ru="Далее" /> →</button>}
            </div>
          </section>
        </div>

        <aside className="k-aside" aria-label={tr('Ваш расчёт')}>
          <div className="k" style={{ fontSize: 13, fontWeight: 600 }}><T ru="ВАШ РАСЧЁТ" /></div>
          {recap.map(([k, v]) => <div className="row" key={k}><span className="k">{k}</span><b>{v}</b></div>)}
          {r.lines.map((l) => <div className="row" key={l.id}><span className="k">{d(l.label)}</span><b>{fmt(l.price)}</b></div>)}
          <div className="total"><span style={{ fontWeight: 600 }}><T ru="Итого ≈" /></span><b>{fmt(r.total)}</b></div>
          <div className="note"><T ru="Ориентировочно. Окончательную стоимость и условия подтверждает менеджер." /></div>
        </aside>
      </main>
    </div>
  );
}
