'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { T, useCatalog, useData, useEventName, useLang, useTr } from '@/components/ctx';
import { useCart } from './store';
import { useRecs } from '@/modules/recommendations/useRecs';
import type { Rec } from '@/modules/recommendations/rules';
import { track } from './track';
import { clampGuests, fmt, fmtShort, hallRange, MAX_GUESTS, MIN_GUESTS, TABLE_SIZE } from '@/lib/pricing';
import { createShareLink } from './share';
import { waLink, waShare } from '@/lib/contact';

/** Число гостей: можно набрать цифрами или нажимать ±10. Применяется сразу, как только число допустимо. */
export function GuestsInput() {
  const { sel, update } = useCart();
  const [draft, setDraft] = useState<string | null>(null); // то, что набирается прямо сейчас
  const commit = () => {
    if (draft !== null) update({ guests: clampGuests(Number(draft) || sel.guests) });
    setDraft(null);
  };
  return (
    <div className="stepper sm">
      <button aria-label="Меньше гостей" onClick={() => { setDraft(null); update({ guests: clampGuests(sel.guests - 10) }); }}>−</button>
      <input
        className="guests-input" inputMode="numeric" pattern="[0-9]*" aria-label="Количество гостей"
        value={draft ?? String(sel.guests)}
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
          const n = Number(digits);
          setDraft(n > MAX_GUESTS ? String(MAX_GUESTS) : digits);
          if (n >= MIN_GUESTS) update({ guests: clampGuests(n) });
        }}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      />
      <button aria-label="Больше гостей" onClick={() => { setDraft(null); update({ guests: clampGuests(sel.guests + 10) }); }}>+</button>
    </div>
  );
}

/**
 * Содержимое «Ваш банкет». variant: side — липкая панель на десктопе, sheet — шторка на телефоне,
 * summary — только сводка (для /calc, там своя форма и рекомендации не нужны).
 * Заголовок и итог с кнопками закреплены, середина прокручивается (на невысоких экранах).
 */
export function CartPanel({ variant }: { variant: 'side' | 'sheet' | 'summary' }) {
  const cat = useCatalog();
  const { lang } = useLang();
  const tr = useTr();
  const d = useData();
  const evName = useEventName();
  const cart = useCart();
  const { sel, result: r, update, remove, toggleAddon, toggleDish, closePanel, setSheet, present, panelOpen, sheet } = cart;
  const [shareErr, setShareErr] = useState('');
  const recs = useRecs(variant === 'side' ? panelOpen : variant === 'sheet' ? sheet : false);
  const track_ = useRef<HTMLDivElement>(null);

  const hallNote = !r.hall ? '' : !r.fits ? tr('Для такого числа гостей менеджер подберёт вариант') : r.isAuto ? tr('подобран по числу гостей · до {cap}', { cap: r.hall.capacity ?? '' }) : tr('выбран вами');

  const takeRec = (x: Rec) => {
    track('rec_click', sel.ev, { key: x.key, kind: x.kind, id: x.id });
    if (x.kind === 'set') update({ set: x.id });
    else if (x.kind === 'addon') toggleAddon(x.id);
    else toggleDish(x.id);
  };

  // «Отправить паре»: одноразовая ссылка на час, выбор в адрес не попадает
  const sendToCouple = async () => {
    setShareErr('');
    try {
      const { url, ttlMinutes } = await createShareLink(sel);
      try { await navigator.clipboard.writeText(url); } catch {}
      window.open(waShare(`Ваш расчёт банкета в Royal Rose (≈ ${fmt(r.total)}). Ссылка одноразовая, действует ${ttlMinutes} минут: ${url}`), '_blank', 'noopener');
    } catch (e) {
      setShareErr(e instanceof Error ? e.message : 'Не удалось создать ссылку');
    }
  };

  return (
    <div className={`cart cart-${variant}`}>
      {variant !== 'summary' && (
        <div className="cart-head">
          <h2><T ru="Ваш банкет" kk="Сіздің банкетіңіз" /></h2>
          {variant === 'side' && !present && (
            <button className="cart-x" onClick={closePanel} aria-label={tr('Свернуть панель')}><T ru="Свернуть ›" /></button>
          )}
          {variant === 'sheet' && <button className="cart-x" onClick={() => setSheet(false)} aria-label={tr('Закрыть')}>✕</button>}
        </div>
      )}

      <div className="cart-body">
        {/* 1. Мероприятие */}
        <section className="cart-sec">
          <div className="cart-cap"><T ru="Мероприятие" kk="Іс-шара" /></div>
          <div className="chips" role="group" aria-label={tr('Мероприятие')}>
            {cat.events.map((e) => (
              <button key={e.id} className="chip" aria-pressed={sel.ev === e.id} onClick={() => update({ ev: sel.ev === e.id ? '' : e.id })}>
                {evName(e)}
              </button>
            ))}
          </div>
        </section>

        {/* 2. Сет */}
        <section className="cart-sec">
          <div className="cart-cap"><T ru="Меню" kk="Мәзір" /></div>
          <div className="seg" role="group" aria-label={tr('Меню')}>
            {cat.sets.map((s) => (
              <button key={s.id} aria-pressed={sel.set === s.id} onClick={() => update({ set: s.id })}>
                <b>{s.name}</b><span>{fmt(s.pricePerGuest)} {tr('/ гость')}</span>
              </button>
            ))}
          </div>
          <details className="cart-more">
            <summary>{tr('Что входит в меню {name}', { name: r.set?.name ?? '' })}</summary>
            <ul className="set-sections">
              {r.set?.sections.map((s) => (
                <li key={s.title}><b>{d(s.title)}</b><span>{s.lines.map(d).join(' · ')}</span></li>
              ))}
            </ul>
          </details>
        </section>

        {/* 3. Гости, столы, зал */}
        <section className="cart-sec">
          <div className="cart-cap"><T ru="Гости" kk="Қонақтар" /></div>
          <GuestsInput />
          <div className="cart-sub">{tr('{n} столов · по {size} гостей за столом', { n: r.tables, size: TABLE_SIZE })}</div>
          <label className="cart-hall">
            <span><T ru="Зал" /></span>
            <select value={r.hall?.id ?? ''} onChange={(e) => update({ hall: e.target.value || undefined })}>
              {r.suitable.map((h) => { const g = hallRange(h); return <option key={h.id} value={h.id}>{g.min ? tr('{name} (от {min} до {max})', { name: d(h.name), min: g.min, max: g.max }) : tr('{name} (до {cap})', { name: d(h.name), cap: g.max })}</option>; })}
            </select>
          </label>
          <div className="cart-sub">{r.hall?.name}: {hallNote}</div>
        </section>

        {/* 4. Добавлено */}
        <section className="cart-sec">
          <div className="cart-cap"><T ru="Добавлено" kk="Қосылды" /></div>
          {r.lines.length === 0 ? (
            <div className="cart-sub">{tr('Пока ничего. Дополнительные услуги можно добавить на странице или из рекомендаций.')}</div>
          ) : (
            <ul className="cart-list">
              {r.lines.map((l) => (
                <li key={`${l.kind}:${l.id}`}>
                  <span>{d(l.label)}</span>
                  <b>{fmt(l.price)}</b>
                  <button aria-label={tr('Убрать: {name}', { name: d(l.label) })} onClick={() => remove(l.kind, l.id)}>×</button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* 6. Рекомендации */}
        {variant !== 'summary' && recs.length > 0 && (
          <section className="cart-sec">
            <div className="cart-cap row">
              <span><T ru="Рекомендуем" kk="Ұсынамыз" /></span>
              <span className="arrows">
                <button aria-label={tr('Назад')} onClick={() => track_.current?.scrollBy({ left: -170, behavior: 'smooth' })}>‹</button>
                <button aria-label={tr('Вперёд')} onClick={() => track_.current?.scrollBy({ left: 170, behavior: 'smooth' })}>›</button>
              </span>
            </div>
            <div className="recs" ref={track_}>
              {recs.map((x) => (
                <div key={x.key} className="rec">
                  <b>{x.kind === 'set' ? x.label.replace(/^Меню/, tr('Меню')) : d(x.label)}</b>
                  <span className="muted">{tr(x.hint).replace(/на гостя$/, tr('на гостя')).replace('/ стол', tr('/ стол'))}</span>
                  <button onClick={() => takeRec(x)}>+ {fmtShort(x.amount, lang)}</button>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* 5 и 7. Итог и действия всегда на виду */}
      <div className="cart-foot">
        <div className="cart-total">
          <span><T ru="Итого ≈" kk="Барлығы ≈" /></span>
          <b>{fmt(r.total)}</b>
        </div>
        {variant !== 'summary' && (
          <div className="cart-actions">
            <Link href="/calc" className="btn" onClick={() => setSheet(false)}>
              <T ru="Рассчитать и забронировать" kk="Есептеп брондау" />
            </Link>
            <a className="cart-wa" target="_blank" rel="noopener" href={waLink(`Здравствуйте! Хочу узнать про дату.\nГостей: ${sel.guests}, меню: ${r.set?.name}, итого ≈ ${fmt(r.total)}`)}>
              <T ru="Спросить про дату в WhatsApp" />
            </a>
            {present && <button className="btn btn-chip" onClick={sendToCouple}><T ru="Отправить паре (ссылка на час)" /></button>}
            {shareErr && <div className="err" role="alert">{shareErr}</div>}
          </div>
        )}
      </div>
    </div>
  );
}

/** Редактирование допов в /calc: те же переключатели, что в меню. */
export function AddonToggles() {
  const cat = useCatalog();
  const d = useData();
  const { sel, toggleAddon, toggleDish, result: r } = useCart();
  const included = new Set(r.set?.dishIds ?? []);
  return (
    <div className="addon-toggles">
      <div className="cart-cap"><T ru="Услуги" /></div>
      {cat.addons.map((a) => (
        <button key={a.id} className="toggle" aria-pressed={sel.addons.includes(a.id)} onClick={() => toggleAddon(a.id)}>
          <b style={{ fontWeight: 600 }}>{sel.addons.includes(a.id) ? '✓' : '+'} {d(a.name)}</b><span>{fmt(a.price)}</span>
        </button>
      ))}
      {cat.dishes.length > 0 && <div className="cart-cap" style={{ marginTop: 12 }}><T ru="Блюда на стол" /></div>}
      {cat.dishes.filter((d) => d.popular).map((d) =>
        included.has(d.id) ? (
          <div key={d.id} className="toggle included"><b style={{ fontWeight: 600 }}>✓ {d.name}</b><span><T ru="в сете" /></span></div>
        ) : (
          <button key={d.id} className="toggle" aria-pressed={sel.dishes.includes(d.id)} onClick={() => toggleDish(d.id)}>
            <b style={{ fontWeight: 600 }}>{sel.dishes.includes(d.id) ? '✓' : '+'} {d.name}</b><span>{fmt(d.pricePerTable)} / стол</span>
          </button>
        ),
      )}
    </div>
  );
}
