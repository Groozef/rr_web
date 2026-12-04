'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Header } from '@/components/Chrome';
import { Turnstile } from '@/components/Turnstile';
import { PhoneField } from '@/components/PhoneField';
import { T, useCatalog, useData, useEventName, useLang, useTr } from '@/components/ctx';
import { ExtrasBlock, SetSections } from '@/components/HomeClient';
import { useCart } from '@/modules/configurator/store';
import { GuestsInput } from '@/modules/configurator/CartPanel';
import { createShareLink } from '@/modules/configurator/share';
import { CONSENT_TEXT } from '@/lib/consent';
import { MAX_CUSTOM, MAX_NOTES, picksSummary, pickSections } from '@/lib/picks';
import { fmt, hallRange, TABLE_SIZE } from '@/lib/pricing';
import type { Via } from '@/lib/phone';
import { waLink } from '@/lib/contact';

type Done = { kind: 'wa' | 'book'; waUrl: string };

const STEPS = [
  { id: 'event', title: 'Мероприятие и гости' },
  { id: 'menu', title: 'Меню' },
  { id: 'dishes', title: 'Блюда' },
  { id: 'extras', title: 'Дополнительно' },
  { id: 'send', title: 'Заявка' },
] as const;

/** Оформление пошагово: квадратные блоки-шаги. Всё, что выбрано на сайте, уже здесь. Дату и детали менеджер обсуждает на консультации. */
export function Checkout() {
  const cat = useCatalog();
  const { sel, result: r, update } = useCart();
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
  const [done, setDone] = useState<Done | null>(null);
  const [shareInfo, setShareInfo] = useState('');
  const onTurnstile = useCallback((t: string) => setTurnstile(t), []);
  const top = useRef<HTMLDivElement>(null);

  // Подписанный токен формы: сервер принимает заявку не раньше чем через пару секунд после открытия формы
  useEffect(() => {
    fetch('/api/form-token').then((x) => x.json()).then((x) => setFormToken(x.token ?? '')).catch(() => {});
  }, []);

  const go = (i: number) => {
    const n = Math.max(0, Math.min(STEPS.length - 1, i));
    setStep(n);
    setSeen((s) => Math.max(s, n));
    requestAnimationFrame(() => top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const sections = pickSections(r.set);
  const chosenCount = sections.reduce((n, s) => n + (sel.picks?.[s.title]?.length ?? 0) + (sel.custom?.[s.title] ? 1 : 0), 0);
  const needCount = sections.reduce((n, s) => n + (s.pick ?? (s.other ? 1 : 0)), 0);
  const equipOn = r.lines.length;

  const status = [
    sel.ev ? `${evName(cat.events.find((e) => e.id === sel.ev)!)} · ${sel.guests}` : tr('не выбрано'),
    r.set ? `${r.set.name} · ${fmt(r.set.pricePerGuest)}` : '',
    sections.length ? tr('выбрано {a} из {b}', { a: chosenCount, b: needCount }) : tr('по желанию'),
    equipOn ? tr('услуг: {n}', { n: equipOn }) : tr('по желанию'),
    fmt(r.total),
  ];

  const pickMenu = (id: string) => update(id === sel.set ? {} : { set: id, picks: {}, custom: {} });

  const togglePick = (title: string, opt: string, max: number) => {
    const cur = sel.picks?.[title] ?? [];
    const next = cur.includes(opt) ? cur.filter((x) => x !== opt) : max === 1 ? [opt] : cur.length < max ? [...cur, opt] : cur;
    update({ picks: { ...sel.picks, [title]: next } });
  };

  async function send(kind: Done['kind']) {
    setError('');
    if (!sel.ev) { go(0); return setError(tr('Выберите мероприятие')); }
    if (!phoneOk) return setError(tr('Введите номер полностью'));
    if (!formRef.current?.reportValidity()) return;
    setBusy(true);
    try {
      const body = JSON.stringify({ name, phone, selection: sel, source: kind === 'wa' ? 'calc-wa' : 'calc-book', consent, website, formToken, turnstile, contactVia: via.join(',') });
      const post = () => fetch('/api/leads', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
      // обрыв связи (не ответ сервера): одна повторная попытка, дубль сервер отсекает сам
      let res: Response;
      try { res = await post(); } catch { await new Promise((r) => setTimeout(r, 1200)); res = await post(); }
      const data = await res.json();
      if (!res.ok) {
        fetch('/api/form-token').then((x) => x.json()).then((x) => setFormToken(x.token ?? '')).catch(() => {}); // токен одноразовый
        throw new Error(data.error ?? 'Ошибка');
      }
      setDone({ kind, waUrl: data.waUrl });
      if (kind === 'wa') window.open(data.waUrl, '_blank', 'noopener');
    } catch (e) {
      // «Failed to fetch» — это обрыв связи, а не ошибка заявки: показываем понятный текст и запасной путь
      const net = e instanceof TypeError;
      setOffline(net);
      setError(net ? tr('Нет связи с сервером. Проверьте интернет и нажмите ещё раз или напишите нам в WhatsApp.') : e instanceof Error ? e.message : tr('Не удалось отправить. Попробуйте ещё раз.'));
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

  const recap = [
    sel.ev ? [tr('Мероприятие'), evName(cat.events.find((e) => e.id === sel.ev)!)] : null,
    [tr('Гости'), tr('{n} гостей · {t} столов', { n: sel.guests, t: r.tables })],
    r.hall ? [tr('Зал'), d(r.hall.name)] : null,
    r.set ? [tr('Меню'), r.set.name] : null,
  ].filter(Boolean) as string[][];
  const pickLines = picksSummary(r.set, sel);

  return (
    <div style={{ minHeight: '100vh' }}>
      <Header cta={false} />
      <main className="wrap k-main">
        <div className="k-left">
          <div ref={top} className="wz-top" />
          <section className="panel wz-head">
            <h1><T ru="Оформление банкета" kk="Банкетті рәсімдеу" /></h1>
            <p className="muted small"><T ru="Пройдите шаги: выбор сохраняется, к любому шагу можно вернуться. Окончательное меню, дату и условия менеджер обсудит с вами на консультации." /></p>
            <ol className="wz-steps" aria-label={tr('Шаги оформления')}>
              {STEPS.map((s, i) => (
                <li key={s.id}>
                  <button type="button" className="wz-step" aria-current={i === step ? 'step' : undefined} data-done={i < seen && i !== step ? '1' : undefined} onClick={() => go(i)}>
                    <span className="wz-num">{i < seen && i !== step ? '✓' : i + 1}</span>
                    <b>{tr(s.title)}</b>
                    <span className="wz-status">{status[i]}</span>
                  </button>
                </li>
              ))}
            </ol>
          </section>

          <section className="panel wz-body" aria-live="polite">
            {step === 0 && (
              <>
                <div className="wz-note"><T ru="Дату и свободные залы менеджер подтвердит на консультации: календаря на сайте нет." /></div>
                <div className="cart-cap"><T ru="Мероприятие" kk="Іс-шара" /></div>
                <div className="chips" role="group" aria-label={tr('Мероприятие')}>
                  {cat.events.map((e) => (
                    <button key={e.id} type="button" className="chip" aria-pressed={sel.ev === e.id} onClick={() => update({ ev: sel.ev === e.id ? '' : e.id })}>{evName(e)}</button>
                  ))}
                </div>
                {sel.ev === 'other' && (
                  <label className="field-label">
                    <span><T ru="Краткое описание" /></span>
                    <input className="input" maxLength={120} value={sel.evNote ?? ''} onChange={(e) => update({ evNote: e.target.value })} placeholder={tr('Опишите мероприятие в двух словах')} />
                  </label>
                )}
                <div className="cart-cap"><T ru="Гости" kk="Қонақтар" /></div>
                <GuestsInput />
                <div className="cart-sub">{tr('{n} столов · по {size} гостей за столом', { n: r.tables, size: TABLE_SIZE })}</div>
                <label className="cart-hall">
                  <span><T ru="Зал" /></span>
                  <select value={r.hall?.id ?? ''} onChange={(e) => update({ hall: e.target.value || undefined })}>
                    {r.suitable.map((h) => { const g = hallRange(h); return <option key={h.id} value={h.id}>{g.min ? tr('{name} (от {min} до {max})', { name: d(h.name), min: g.min, max: g.max }) : tr('{name} (до {cap})', { name: d(h.name), cap: g.max })}</option>; })}
                  </select>
                </label>
                {r.hall && <div className="cart-sub">{d(r.hall.name)}: {!r.fits ? tr('Для такого числа гостей менеджер подберёт вариант') : r.isAuto ? tr('подобран по числу гостей · до {cap}', { cap: r.hall.capacity ?? '' }) : tr('выбран вами')}</div>}
                <div className="wz-photo ph ar-169"><T ru="Место для фото зала" /></div>
              </>
            )}

            {step === 1 && (
              <>
                <div className="wz-note"><T ru="Цена за гостя. Состав можно уточнить и скорректировать на консультации." /></div>
                <div className="wz-sets">
                  {cat.sets.map((s) => {
                    const on = sel.set === s.id;
                    return (
                      <article key={s.id} className={`wz-set ${on ? 'on' : ''}`}>
                        <div className="wz-photo ph ar-169"><T ru="Фото меню" /></div>
                        <div className="set-top">
                          <h3>{s.name} {s.badge && <span className="badge">{s.badge}</span>}</h3>
                          <span className="price">{fmt(s.pricePerGuest)}</span>
                        </div>
                        <p className="muted small">{d(s.description)}</p>
                        <details className="cart-more"><summary><T ru="Что входит в меню" kk="Мәзірге не кіреді" /></summary><SetSections set={s} /></details>
                        <button type="button" className={`btn ${on ? '' : 'btn-chip'}`} aria-pressed={on} onClick={() => pickMenu(s.id)}>
                          {on ? <T ru="✓ Выбрано" /> : <T ru="Выбрать это меню" kk="Осы мәзірді таңдау" />}
                        </button>
                      </article>
                    );
                  })}
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <div className="wz-note"><T ru="Выбор блюд входит в стоимость меню и цену не меняет. Он предварительный: окончательное меню согласует менеджер на консультации." /></div>
                {sections.length === 0 && <p className="muted"><T ru="В этом меню блюда выбирать не нужно." /></p>}
                {sections.map((s) => {
                  const max = s.pick ?? 1;
                  const cur = sel.picks?.[s.title] ?? [];
                  return (
                    <div key={s.title} className="wz-dish">
                      <div className="row-between">
                        <h3>{d(s.title)}</h3>
                        {s.pick ? <span className="muted small">{(s.options?.length ?? 0) > 0 ? tr('выберите {n}', { n: max }) : tr('выбрать: {n}', { n: max })}</span> : null}
                      </div>
                      {(s.options?.length ?? 0) > 0 ? (
                        <div className="wz-opts">
                          {s.options!.map((o) => (
                            <button key={o} type="button" className="wz-opt" aria-pressed={cur.includes(o)} onClick={() => togglePick(s.title, o, max)}>
                              <span className="wz-photo ph ar-43"><T ru="Фото блюда" /></span>
                              <b>{cur.includes(o) ? '✓ ' : ''}{d(o)}</b>
                            </button>
                          ))}
                        </div>
                      ) : (
                        s.pick ? <div className="wz-soon"><T ru="Блюда из этого раздела согласует менеджер. Можно написать пожелание:" /></div> : null
                      )}
                      {(s.other || (s.options?.length ?? 0) === 0) && (
                        <label className="field-label">
                          <span>{s.other ? ((s.options?.length ?? 0) > 0 ? tr('Или другое блюдо') : tr('Своё блюдо (например, национальное)')) : tr('Пожелание к этому разделу')}</span>
                          <input className="input" maxLength={MAX_CUSTOM} value={sel.custom?.[s.title] ?? ''} onChange={(e) => update({ custom: { ...sel.custom, [s.title]: e.target.value } })} placeholder={tr('Название блюда, менеджер согласует')} />
                        </label>
                      )}
                    </div>
                  );
                })}
                <label className="field-label">
                  <span><T ru="Пожелания по меню (необязательно)" /></span>
                  <textarea className="input" rows={3} maxLength={MAX_NOTES} value={sel.notes ?? ''} onChange={(e) => update({ notes: e.target.value })} placeholder={tr('Например: без острого, нужны блюда для детей')} />
                </label>
              </>
            )}

            {step === 3 && (
              <>
                <div className="wz-note"><T ru="Торты на заказ и оформление зала обсуждаются индивидуально: цены и варианты вам покажет менеджер." /></div>
                <ExtrasBlock />
              </>
            )}

            {step === 4 && (
              <>
                <div className="wz-note"><T ru="Менеджер свяжется с вами, обсудит дату и условия брони. Онлайн-оплаты на сайте нет." /></div>
                {done ? (
                  <div role="status" className="wz-done">
                    <b><T ru="Заявка принята ✓" /></b>
                    <span>{done.kind === 'book' ? tr('Менеджер свяжется с вами, обсудит дату и условия.') : tr('Расчёт отправлен. Если WhatsApp не открылся, нажмите кнопку.')}</span>
                    <a className="btn" href={done.waUrl} target="_blank" rel="noopener"><T ru="Открыть WhatsApp" /></a>
                  </div>
                ) : (
                  <form ref={formRef} onSubmit={(e) => e.preventDefault()} className="wz-form">
                    <label className="field-label"><T ru="Имя" />
                      <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder={tr('Как к вам обращаться')} required minLength={2} maxLength={60} autoComplete="name" />
                    </label>
                    <PhoneField onChange={(p, ok) => { setPhone(p); setPhoneOk(ok); }} via={via} onVia={setVia} />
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
                    {offline && <a className="btn btn-chip" href={waLink(`Здравствуйте! Хочу консультацию по банкету. Меня зовут ${name}.`)} target="_blank" rel="noopener"><T ru="Написать в WhatsApp вместо этого" /></a>}
                    <div className="btn-row">
                      <button type="button" className="btn" disabled={busy || !consent || !phoneOk} onClick={() => send('wa')}>{busy ? tr('Отправляем…') : tr('Получить расчёт в WhatsApp')}</button>
                      <button type="button" className="btn btn-chip" disabled={busy || !consent || !phoneOk} onClick={() => send('book')}>{tr('Оставить заявку')}</button>
                    </div>
                  </form>
                )}
              </>
            )}

            <div className="wz-nav">
              <button type="button" className="btn btn-chip" onClick={() => go(step - 1)} disabled={step === 0}>← <T ru="Назад" /></button>
              {step < STEPS.length - 1 && <button type="button" className="btn" onClick={() => go(step + 1)}><T ru="Далее" /> →</button>}
            </div>
          </section>
        </div>

        <aside className="k-aside" aria-label={tr('Ваш расчёт')}>
          <div className="k" style={{ fontSize: 13, fontWeight: 600 }}><T ru="ВАШ РАСЧЁТ" /></div>
          {recap.map(([k, v]) => <div className="row" key={k}><span className="k">{k}</span><b>{v}</b></div>)}
          {pickLines.map((l) => <div key={l} className="note" style={{ color: 'var(--on-dark-muted)' }}>{l}</div>)}
          {r.lines.map((l) => <div className="row" key={l.id}><span className="k">{d(l.label)}</span><b>{fmt(l.price)}</b></div>)}
          <div className="total"><span style={{ fontWeight: 600 }}><T ru="Итого ≈" /></span><b>{fmt(r.total)}</b></div>
          <div className="note"><T ru="Ориентировочно. Окончательную стоимость и условия подтверждает менеджер." /></div>
          <button type="button" className="btn btn-dark2" onClick={share}>{tr('Отправить расчёт ссылкой (одноразовая, на 1 час)')}</button>
          {shareInfo && <div className="note" role="status">{shareInfo}</div>}
        </aside>
      </main>
    </div>
  );
}
