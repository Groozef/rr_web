'use client';

import Link from 'next/link';
import { T, useCatalog } from './ctx';
import { useCart } from '@/modules/configurator/store';
import { fmt } from '@/lib/pricing';

/** Сеты: кнопка пишет выбор в общую корзину (панель справа обновляется сразу). */
export function SetCards() {
  const { sets } = useCatalog();
  const { sel, update } = useCart();
  return (
    <div className="grid fixed-2">
      {sets.map((s) => {
        const on = sel.set === s.id;
        return (
          <article key={s.id} className={`card set-card ${on ? 'feat' : ''}`}>
            <div className="ph ar-169">ФОТО СТОЛА</div>
            <div className="set-body">
              <div className="set-top">
                <h3>{s.name} {s.badge && <span className="badge">{s.badge}</span>}</h3>
                <span className="price">от {fmt(s.pricePerGuest)}</span>
              </div>
              <p className="muted small">{s.description} [Состав]</p>
              <button className={`btn ${on ? '' : 'btn-chip'}`} aria-pressed={on} style={{ marginTop: 6 }} onClick={() => update({ set: s.id })}>
                {on ? '✓ Выбран' : <T ru="Выбрать этот сет" kk="Осы сетті таңдау" />}
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}

/** «Часто докупают»: плюс добавляет блюдо в корзину, блюда из выбранного сета помечены. */
export function PopularStrip() {
  const { dishes } = useCatalog();
  const { sel, toggleDish, result } = useCart();
  const included = new Set(result.set?.dishIds ?? []);
  const popular = dishes.filter((d) => d.popular).slice(0, 6);
  return (
    <>
      <div className="row-between" style={{ marginBottom: 16 }}>
        <h2 className="h2" style={{ fontSize: 28 }}><T ru="Часто докупают к сету" kk="Сетке жиі қосады" /></h2>
        <Link href="/menu" style={{ fontWeight: 700 }}><T ru="Всё меню →" kk="Бүкіл мәзір →" /></Link>
      </div>
      <div className="grid fixed-3">
        {popular.map((d) => {
          const inSet = included.has(d.id);
          const on = sel.dishes.includes(d.id);
          return (
            <div key={d.id} className="mini">
              <span className="ph ar-11" />
              <span className="mini-body">
                <b>{d.name}</b>
                <span className="mini-foot">
                  <span>{inSet ? 'в сете' : `${fmt(d.pricePerTable)} / стол`}</span>
                  {inSet ? (
                    <span className="plus on" aria-hidden="true">✓</span>
                  ) : (
                    <button className={`plus ${on ? 'on' : ''}`} aria-pressed={on} aria-label={`${on ? 'Убрать' : 'Добавить'}: ${d.name}`} onClick={() => toggleDish(d.id)}>
                      {on ? '✓' : '+'}
                    </button>
                  )}
                </span>
              </span>
            </div>
          );
        })}
      </div>
      <p className="muted" style={{ marginTop: 10, fontSize: 13 }}>Демо-цены.</p>
    </>
  );
}
