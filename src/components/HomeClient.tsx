'use client';

import Link from 'next/link';
import { T, useCatalog } from './ctx';
import { useCart } from '@/modules/configurator/store';
import { addonPrice, fmt } from '@/lib/pricing';
import { BUSINESS, waLink } from '@/lib/contact';
import type { SetDTO } from '@/lib/types';

/** Состав тарифа списком: «Заголовок — строка · строка». Используется на главной и в меню. */
export function SetSections({ set }: { set: SetDTO }) {
  return (
    <ul className="set-sections">
      {set.sections.map((s) => (
        <li key={s.title}>
          <b>{s.title}</b>
          <span>{s.lines.join(' · ')}</span>
        </li>
      ))}
    </ul>
  );
}

/** Тарифы меню: кнопка пишет выбор в общую корзину (панель справа обновляется сразу). */
export function SetCards({ compact = true }: { compact?: boolean }) {
  const { sets } = useCatalog();
  const { sel, update } = useCart();
  return (
    <div className="grid fixed-2">
      {sets.map((s) => {
        const on = sel.set === s.id;
        return (
          <article key={s.id} className={`card set-card ${on ? 'feat' : ''}`}>
            <div className="set-body">
              <div className="set-top">
                <h3>{s.name} {s.badge && <span className="badge">{s.badge}</span>}</h3>
                <span className="price">{fmt(s.pricePerGuest)}</span>
              </div>
              <div className="muted small" style={{ marginTop: -6 }}>за гостя</div>
              <p className="muted small">{s.description}</p>
              {compact ? (
                <details className="cart-more">
                  <summary><T ru="Что входит в меню" kk="Мәзірге не кіреді" /></summary>
                  <SetSections set={s} />
                </details>
              ) : (
                <SetSections set={s} />
              )}
              <button className={`btn ${on ? '' : 'btn-chip'}`} aria-pressed={on} style={{ marginTop: 6 }} onClick={() => update({ set: s.id })}>
                {on ? '✓ Выбрано' : <T ru="Выбрать это меню" kk="Осы мәзірді таңдау" />}
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}

/** «Дополнительно»: оборудование (цена по залу, добавляется в расчёт), торты на заказ и Decor Studio (по запросу). */
export function ExtrasBlock() {
  const { addons, halls } = useCatalog();
  const { sel, toggleAddon, result } = useCart();
  const equip = addons.find((a) => a.id === 'equip');
  const on = !!equip && sel.addons.includes(equip.id);
  const bookable = halls.filter((h) => h.capacity);

  return (
    <div className="grid fixed-3">
      {equip && (
        <div className="card extra">
          <h3>Оборудование</h3>
          <p className="muted small">Музыкальное и световое оборудование, тросовая кино-система съёмки (2 видеокамеры).</p>
          <ul className="extra-prices">
            {bookable.map((h) => (
              <li key={h.id}><span>{h.name}</span><b>{fmt(addonPrice(equip, h.id))}</b></li>
            ))}
          </ul>
          <button className={`btn ${on ? '' : 'btn-chip'}`} aria-pressed={on} onClick={() => toggleAddon(equip.id)}>
            {on ? `✓ Добавлено · ${fmt(addonPrice(equip, result.hall?.id))}` : `+ Добавить для ${result.hall?.name ?? 'зала'}`}
          </button>
        </div>
      )}
      <div className="card extra">
        <h3>Торты на заказ</h3>
        <p className="muted small">По вкусной цене. Подберём и согласуем в WhatsApp.</p>
        <a className="btn btn-chip" target="_blank" rel="noopener" href={waLink('Здравствуйте! Хочу узнать про торт на заказ.')}>Узнать цену</a>
      </div>
      <div className="card extra">
        <h3>Decor Studio</h3>
        <p className="muted small">Весь спектр услуг по оформлению: цифровое украшение, оформление зала живыми цветами, незабываемый выход.</p>
        <a className="btn btn-chip" href={`tel:${BUSINESS.decorPhone.replace(/\s/g, '')}`}>{BUSINESS.decorPhone}</a>
      </div>
    </div>
  );
}

