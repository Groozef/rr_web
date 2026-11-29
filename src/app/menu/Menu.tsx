'use client';

import { useState } from 'react';
import { Header, FloatingContact } from '@/components/Chrome';
import { T, useCatalog } from '@/components/ctx';
import { useCart } from '@/modules/configurator/store';
import { Shell } from '@/modules/configurator/Shell';
import { fmt } from '@/lib/pricing';

export function Menu() {
  const cat = useCatalog();
  const { sel, update, toggleDish, result: r } = useCart();
  const [catId, setCatId] = useState('all');

  const included = new Set(r.set?.dishIds ?? []);
  const catName = Object.fromEntries(cat.categories.map((c) => [c.id, c.name]));
  const dishes = cat.dishes.filter((d) => catId === 'all' || d.categoryId === catId);

  return (
    <div className="page-pad">
      <Header cta={false} />

      <section className="wrap" style={{ paddingTop: 32 }}>
        <h1 className="h2" style={{ fontSize: 40 }}><T ru="Меню · добавить к сету" kk="Мәзір · сетке қосу" /></h1>
        <p className="muted" style={{ marginTop: 8 }}>Цена за стол ({r.tables} столов по вашему расчёту). Блюда, которые уже есть в вашем сете, отмечены. Демо-цены.</p>
        <div className="btn-row" style={{ marginTop: 16, alignItems: 'center', gap: 8 }}>
          <span className="muted" style={{ fontWeight: 600, fontSize: 14 }}>Ваш сет:</span>
          {cat.sets.map((s) => (
            <button key={s.id} className="cat" aria-pressed={sel.set === s.id} style={{ borderRadius: 10, minHeight: 40, padding: '9px 14px', fontWeight: 700 }} onClick={() => update({ set: s.id })}>
              {s.name} · {Math.round(s.pricePerGuest / 1000)}к
            </button>
          ))}
        </div>
      </section>

      <div className="wrap">
        <Shell>
          <div className="cats">
            <div className="cats-in" role="group" aria-label="Категории" style={{ paddingLeft: 0, paddingRight: 0 }}>
              {[{ id: 'all', name: 'Все' }, ...cat.categories].map((c) => (
                <button key={c.id} className="cat" aria-pressed={catId === c.id} onClick={() => setCatId(c.id)}>{c.name}</button>
              ))}
            </div>
          </div>

          <div className="grid fixed-3">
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
          <div style={{ height: 40 }} />
        </Shell>
      </div>

      <FloatingContact />
    </div>
  );
}
