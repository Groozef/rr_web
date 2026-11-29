'use client';

import { useEffect, useMemo, useState } from 'react';
import { useCatalog } from './Providers';
import { dateState, freeHalls } from '@/lib/availability';
import type { Availability } from '@/lib/types';

const MONTHS = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
const WEEK = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const MAX_MONTHS_AHEAD = 18;
const pad = (n: number) => String(n).padStart(2, '0');
const keyOf = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;

export function DatePicker({ value, onChange, guests }: { value: string; onChange: (d: string) => void; guests: number }) {
  const { halls } = useCatalog();
  const now = new Date();
  const todayKey = keyOf(now.getFullYear(), now.getMonth(), now.getDate());
  const start = value ? new Date(value + 'T00:00:00') : now;
  const [view, setView] = useState({ y: start.getFullYear(), m: start.getMonth() });
  const [av, setAv] = useState<Availability>({});
  const [loaded, setLoaded] = useState(false);

  // Загружаем занятость видимого месяца и накапливаем в кэше
  useEffect(() => {
    const last = new Date(view.y, view.m + 1, 0).getDate();
    const q = new URLSearchParams({ from: keyOf(view.y, view.m, 1), to: keyOf(view.y, view.m, last) });
    let alive = true;
    fetch(`/api/availability?${q}`)
      .then((r) => (r.ok ? r.json() : {}))
      .then((d: Availability) => { if (alive) { setAv((cur) => ({ ...cur, ...d })); setLoaded(true); } })
      .catch(() => alive && setLoaded(true));
    return () => { alive = false; };
  }, [view.y, view.m]);

  const cells = useMemo(() => {
    const offset = (new Date(view.y, view.m, 1).getDay() + 6) % 7; // неделя с понедельника
    const days = new Date(view.y, view.m + 1, 0).getDate();
    return [...Array(offset).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)] as (number | null)[];
  }, [view.y, view.m]);

  const atMin = view.y === now.getFullYear() && view.m === now.getMonth();
  const atMax = (view.y - now.getFullYear()) * 12 + view.m - now.getMonth() >= MAX_MONTHS_AHEAD;
  const shift = (d: number) => setView(({ y, m }) => { const t = new Date(y, m + d, 1); return { y: t.getFullYear(), m: t.getMonth() }; });

  const selState = value ? dateState(av, value, halls, guests) : null;
  const free = value ? freeHalls(av, value, halls, guests) : [];

  return (
    <div className="cal">
      <div className="cal-head">
        <button type="button" aria-label="Предыдущий месяц" onClick={() => shift(-1)} disabled={atMin}>‹</button>
        <b aria-live="polite">{MONTHS[view.m]} {view.y}</b>
        <button type="button" aria-label="Следующий месяц" onClick={() => shift(1)} disabled={atMax}>›</button>
      </div>
      <div className="cal-grid" role="grid">
        {WEEK.map((w) => <span key={w} className="cal-w">{w}</span>)}
        {cells.map((d, i) => {
          if (!d) return <span key={`e${i}`} />;
          const key = keyOf(view.y, view.m, d);
          const past = key < todayKey;
          const st = past ? 'booked' : dateState(av, key, halls, guests);
          const disabled = past || st !== 'free';
          const label = `${d} ${MONTHS[view.m].toLowerCase()}, ${past ? 'прошла' : st === 'free' ? 'свободно' : st === 'hold' ? 'предварительно занято' : 'занято'}`;
          return (
            <button
              key={key} type="button" disabled={disabled} aria-label={label} aria-pressed={value === key}
              className={`cal-d ${past ? 'past' : st} ${value === key ? 'sel' : ''}`}
              onClick={() => onChange(value === key ? '' : key)}
            >{d}</button>
          );
        })}
      </div>
      <div className="cal-legend">
        <span><i className="free" /> свободно</span>
        <span><i className="hold" /> предварительно занято</span>
        <span><i className="booked" /> занято</span>
      </div>
      {value && selState === 'free' && (
        <div className="cal-note" role="status">
          {value.split('-').reverse().join('.')} свободно по нашим данным{free.length ? `: ${free.map((h) => h.name).join(', ')}` : ''}. Дату подтверждает менеджер.
        </div>
      )}
      <div className="cal-note muted">
        {loaded ? 'Занятые даты в демо тестовые. ' : 'Загружаем занятость… '}Окончательно дату подтверждает менеджер.
      </div>
    </div>
  );
}
