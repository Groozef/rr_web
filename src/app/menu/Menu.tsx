'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Header } from '@/components/Chrome';
import { T, useCalc, useCatalog } from '@/components/Providers';
import { calc, clampGuests, fmt, tablesFor, MAX_TABLES, MIN_GUESTS, TABLE_SIZE } from '@/lib/pricing';

// «1 стол, 2 стола, 5 столов»
const tablesWord = (n: number) => {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return 'стол';
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return 'стола';
  return 'столов';
};

export function Menu() {
  const cat = useCatalog();
  const { sel, update, toggleDish } = useCalc();
  const [catId, setCatId] = useState('all');
  const [draft, setDraft] = useState<string | null>(null); // то, что набирается вручную в поле столов
  const minTables = tablesFor(MIN_GUESTS);

  // Число столов → гости (по TABLE_SIZE на стол); live=true — пока пользователь печатает, поле не перезаписываем
  const setTables = (n: number, live = false) => {
    const t = Math.min(MAX_TABLES, Math.max(minTables, Math.round(n)));
    update({ guests: clampGuests(t * TABLE_SIZE) });
    if (!live) setDraft(null);
  };

  const r = calc(cat, sel);
  const included = new Set(r.set?.dishIds ?? []);
  const catName = Object.fromEntries(cat.categories.map((c) => [c.id, c.name]));
  const tables = tablesFor(sel.guests);
  const dishes = cat.dishes.filter((d) => catId === 'all' || d.categoryId === catId);
  const picked = r.lines.filter((l) => l.kind === 'dish');
  const sum = picked.reduce((s, l) => s + l.price, 0);

  return (
    <div style={{ minHeight: '100vh', paddingBottom: 96 }}>
      <Header cta={false} />

      <section className="wrap" style={{ paddingTop: 32 }}>
        <h1 className="h2" style={{ fontSize: 40 }}><T ru="Меню · добавить к сету" kk="Мәзір · сетке қосу" /></h1>
        <p className="muted" style={{ marginTop: 8 }}>Цена за стол. Блюда, которые уже есть в вашем сете, отмечены. Демо-цены.</p>
        <div className="btn-row" style={{ marginTop: 16, alignItems: 'center', gap: 8 }}>
          <span className="muted" style={{ fontWeight: 600, fontSize: 14 }}>Ваш сет:</span>
          {cat.sets.map((s) => (
            <button key={s.id} className="cat" aria-pressed={sel.set === s.id} style={{ borderRadius: 10, minHeight: 40, padding: '9px 14px', fontWeight: 700 }} onClick={() => update({ set: s.id })}>
              {s.name} · {Math.round(s.pricePerGuest / 1000)}к
            </button>
          ))}
        </div>
      </section>

      <div className="cats">
        <div className="wrap cats-in" role="group" aria-label="Категории">
          {[{ id: 'all', name: 'Все' }, ...cat.categories].map((c) => (
            <button key={c.id} className="cat" aria-pressed={catId === c.id} onClick={() => setCatId(c.id)}>{c.name}</button>
          ))}
        </div>
      </div>

      <section className="wrap">
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))' }}>
          {dishes.map((d) => {
            const inSet = included.has(d.id);
            const on = sel.dishes.includes(d.id) && !inSet;
            return (
              <div key={d.id} className={`dish ${on ? 'on' : ''}`}>
                <div className="ph ar-43" style={{ position: 'relative' }}>
                  {d.popular && !inSet && <span className="hit">Часто берут</span>}
                </div>
                <div className="dish-body">
                  <span style={{ fontSize: 12, color: 'var(--subtle)', fontWeight: 600 }}>{catName[d.categoryId]}</span>
                  <span style={{ fontSize: 16, fontWeight: 700, lineHeight: 1.3 }}>{d.name}</span>
                  <span className="muted" style={{ fontSize: 13 }}>{inSet ? 'уже входит в ваш сет' : d.note}</span>
                  <div className="dish-foot">
                    <b style={{ fontSize: 15 }}>{inSet ? 'в сете' : `${fmt(d.pricePerTable)} / стол`}</b>
                    {inSet ? (
                      <span className="btn btn-sm" aria-disabled="true">✓ В сете</span>
                    ) : (
                      <button className={`btn btn-sm ${on ? '' : 'btn-chip'}`} aria-pressed={on} onClick={() => toggleDish(d.id)}>
                        {on ? '✓ Добавлено' : '+ Добавить'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <div className="sumbar">
        <div className="wrap sumbar-in">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button className="sq" aria-label="Меньше столов" onClick={() => setTables(tables - 1)}>−</button>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 15, fontWeight: 700 }}>
              <input
                className="sq-input" inputMode="numeric" pattern="[0-9]*" aria-label="Количество столов"
                value={draft ?? String(tables)}
                onChange={(e) => {
                  const v = e.target.value.replace(/\D/g, '').slice(0, 3);
                  setDraft(v);
                  if (Number(v) >= minTables) setTables(Number(v), true);
                }}
                onBlur={() => { setTables(Number(draft ?? tables) || tables); setDraft(null); }}
                onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
              />
              {tablesWord(tables)}
            </label>
            <button className="sq" aria-label="Больше столов" onClick={() => setTables(tables + 1)}>+</button>
            <span style={{ fontSize: 13, color: 'var(--on-dark-muted)' }}>
              по {TABLE_SIZE} гостей за столом · ≈ {sel.guests} гостей
              {picked.length ? ` · добавлено позиций: ${picked.length}` : ''}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <span style={{ fontSize: 22, fontWeight: 800 }}>+ {fmt(sum)}</span>
            <Link href="/constructor?step=4" className="btn btn-white btn-sm" style={{ padding: '12px 18px' }}>Добавить в расчёт</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
