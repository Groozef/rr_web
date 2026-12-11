'use client';

// Шаги оформления банкета. Не привязаны к корзине сайта: получают выбор и функцию изменения,
// поэтому их используют и публичная заявка (/calc), и анкета клиента по ссылке, и анкета в админке.
import { useState } from 'react';
import { T, useCatalog, useData, useEventName, useTr } from '@/components/ctx';
import { ExtrasView, SetSections } from '@/components/HomeClient';
import { MAX_CUSTOM, pickSections } from '@/lib/picks';
import { calc, clampGuests, fmt, hallRange, MAX_GUESTS, MIN_GUESTS, TABLE_SIZE } from '@/lib/pricing';
import type { Selection } from '@/lib/types';

export type StepApi = { sel: Selection; r: ReturnType<typeof calc>; update: (patch: Partial<Selection>) => void };

/** Число гостей: набрать цифрами или ±10. Применяется сразу, как только число допустимо. */
export function GuestsField({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft !== null) onChange(clampGuests(Number(draft) || value));
    setDraft(null);
  };
  return (
    <div className="stepper sm">
      <button type="button" aria-label="Меньше гостей" onClick={() => { setDraft(null); onChange(clampGuests(value - 10)); }}>−</button>
      <input
        className="guests-input" inputMode="numeric" pattern="[0-9]*" aria-label="Количество гостей"
        value={draft ?? String(value)}
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
          const n = Number(digits);
          setDraft(n > MAX_GUESTS ? String(MAX_GUESTS) : digits);
          if (n >= MIN_GUESTS) onChange(clampGuests(n));
        }}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      />
      <button type="button" aria-label="Больше гостей" onClick={() => { setDraft(null); onChange(clampGuests(value + 10)); }}>+</button>
    </div>
  );
}

/** Полоса квадратных блоков-шагов со стрелками. */
export function StepperBar({ titles, status, step, seen, go }: { titles: string[]; status: string[]; step: number; seen: number; go: (i: number) => void }) {
  const tr = useTr();
  return (
    <ol className="wz-steps" aria-label={tr('Шаги оформления')}>
      {titles.map((title, i) => {
        const done = i < seen && i !== step;
        return (
          <li key={title}>
            <button type="button" className="wz-step" aria-current={i === step ? 'step' : undefined} data-done={done ? '1' : undefined} onClick={() => go(i)}>
              <span className="wz-num">{done ? '✓' : i + 1}</span>
              <b>{tr(title)}</b>
              <span className="wz-status">{status[i]}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

/** Шаг: мероприятие, гости, зал. */
export function StepEvent({ sel, r, update }: StepApi) {
  const cat = useCatalog();
  const tr = useTr();
  const d = useData();
  const evName = useEventName();
  return (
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
      <GuestsField value={sel.guests} onChange={(n) => update({ guests: n })} />
      <div className="cart-sub">{tr('{n} столов · по {size} гостей за столом', { n: r.tables, size: TABLE_SIZE })}</div>
      <label className="cart-hall">
        <span><T ru="Зал" /></span>
        <select value={r.hall?.id ?? ''} onChange={(e) => update({ hall: e.target.value || undefined })}>
          {r.suitable.map((h) => {
            const g = hallRange(h);
            return <option key={h.id} value={h.id}>{g.min ? tr('{name} (от {min} до {max})', { name: d(h.name), min: g.min, max: g.max }) : tr('{name} (до {cap})', { name: d(h.name), cap: g.max })}</option>;
          })}
        </select>
      </label>
      {r.hall && <div className="cart-sub">{d(r.hall.name)}: {!r.fits ? tr('Для такого числа гостей менеджер подберёт вариант') : r.isAuto ? tr('подобран по числу гостей · до {cap}', { cap: r.hall.capacity ?? '' }) : tr('выбран вами')}</div>}
      {r.hall?.imageUrl && <img className="wz-photo" src={r.hall.imageUrl} alt={d(r.hall.name)} style={{ aspectRatio: '16 / 9', objectFit: 'cover' }} />}
    </>
  );
}

/** Шаг: тариф. При смене тарифа выбор блюд сбрасывается (у тарифов разные разделы). */
export function StepMenu({ sel, update }: StepApi) {
  const cat = useCatalog();
  const d = useData();
  return (
    <>
      <div className="wz-note"><T ru="Цена за гостя. Состав можно уточнить и скорректировать на консультации." /></div>
      <div className="wz-sets">
        {cat.sets.map((s) => {
          const on = sel.set === s.id;
          return (
            <article key={s.id} className={`wz-set ${on ? 'on' : ''}`}>
              {s.imageUrl ? <img className="wz-photo ar-169" src={s.imageUrl} alt={s.name} loading="lazy" style={{ objectFit: 'cover', width: '100%' }} /> : <div className="wz-photo ph ar-169"><T ru="Фото меню" /></div>}
              <div className="set-top">
                <h3>{s.name} {s.badge && <span className="badge">{s.badge}</span>}</h3>
                <span className="price">{fmt(s.pricePerGuest)}</span>
              </div>
              <p className="muted small">{d(s.description)}</p>
              <details className="cart-more"><summary><T ru="Что входит в меню" kk="Мәзірге не кіреді" /></summary><SetSections set={s} /></details>
              <button type="button" className={`btn ${on ? '' : 'btn-chip'}`} aria-pressed={on} onClick={() => update(on ? {} : { set: s.id, picks: {}, custom: {} })}>
                {on ? <T ru="✓ Выбрано" /> : s.ctaLabel ? s.ctaLabel : <T ru="Выбрать это меню" kk="Осы мәзірді таңдау" />}
              </button>
            </article>
          );
        })}
      </div>
    </>
  );
}

/** Шаг: блюда внутри тарифа (входят в цену). Только в анкете по ссылке и в админке. */
export function StepDishes({ sel, r, update }: StepApi) {
  const tr = useTr();
  const d = useData();
  const sections = pickSections(r.set);
  const toggle = (title: string, opt: string, max: number) => {
    const cur = sel.picks?.[title] ?? [];
    const next = cur.includes(opt) ? cur.filter((x) => x !== opt) : max === 1 ? [opt] : cur.length < max ? [...cur, opt] : cur;
    update({ picks: { ...sel.picks, [title]: next } });
  };
  return (
    <>
      <div className="wz-note"><T ru="Выбор блюд входит в стоимость меню и цену не меняет. Он предварительный: окончательное меню согласует менеджер на консультации." /></div>
      {sections.length === 0 && <p className="muted"><T ru="В этом меню блюда выбирать не нужно." /></p>}
      {sections.map((s) => {
        const max = s.pick ?? 1;
        const cur = sel.picks?.[s.title] ?? [];
        const hasOpts = (s.options?.length ?? 0) > 0;
        return (
          <div key={s.title} className="wz-dish">
            <div className="row-between">
              <h3>{d(s.title)}</h3>
              {s.pick ? <span className="muted small">{hasOpts ? tr('выбрано {a} из {b}', { a: cur.length, b: max }) : tr('выбрать: {n}', { n: max })}</span> : null}
            </div>
            {hasOpts ? (
              s.options!.length > 8 ? (
                <div className="chips" role="group" aria-label={d(s.title)}>
                  {s.options!.map((o) => {
                    const on = cur.includes(o);
                    return <button key={o} type="button" className="chip" aria-pressed={on} disabled={!on && max > 1 && cur.length >= max} onClick={() => toggle(s.title, o, max)}>{d(o)}</button>;
                  })}
                </div>
              ) : (
                <div className="wz-opts">
                  {s.options!.map((o) => (
                    <button key={o} type="button" className="wz-opt" aria-pressed={cur.includes(o)} onClick={() => toggle(s.title, o, max)}>
                      <span className="wz-photo ph ar-43"><T ru="Фото блюда" /></span>
                      <b>{cur.includes(o) ? '✓ ' : ''}{d(o)}</b>
                    </button>
                  ))}
                </div>
              )
            ) : (
              s.pick ? <div className="wz-soon"><T ru="Блюда из этого раздела согласует менеджер. Можно написать пожелание:" /></div> : null
            )}
            {(s.other || !hasOpts) && (
              <label className="field-label">
                <span>{s.other ? (hasOpts ? tr('Или другое блюдо') : tr('Своё блюдо (например, национальное)')) : tr('Пожелание к этому разделу')}</span>
                <input className="input" maxLength={MAX_CUSTOM} value={sel.custom?.[s.title] ?? ''} onChange={(e) => update({ custom: { ...sel.custom, [s.title]: e.target.value } })} placeholder={tr('Название блюда, менеджер согласует')} />
              </label>
            )}
          </div>
        );
      })}
    </>
  );
}

/** Шаг: дополнительные услуги. */
export function StepExtras({ sel, r, update }: StepApi) {
  const toggle = (id: string) => update({ addons: sel.addons.includes(id) ? sel.addons.filter((x) => x !== id) : [...sel.addons, id] });
  return (
    <>
      <div className="wz-note"><T ru="Услуги без цены (фото, фуршет, оформление) и торты на заказ менеджер обсудит с вами индивидуально: цены и варианты он покажет." /></div>
      <ExtrasView addonIds={sel.addons} onToggle={toggle} hall={r.hall ?? undefined} />
    </>
  );
}
