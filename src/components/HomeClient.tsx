'use client';

import Link from 'next/link';
import { T, useCatalog, useData, useSite, useTr } from './ctx';
import { useCart } from '@/modules/configurator/store';
import { EditLink } from './EditLink';
import { addonPrice, fmt } from '@/lib/pricing';
import { BUSINESS, waLink } from '@/lib/contact';
import type { SetDTO } from '@/lib/types';

/** Состав тарифа списком: «Заголовок — строка · строка». Используется на главной и в меню. */
export function SetSections({ set }: { set: SetDTO }) {
  const d = useData();
  return (
    <ul className="set-sections">
      {set.sections.map((s) => (
        <li key={s.title}>
          <b>{d(s.title)}</b>
          <span>{s.lines.map(d).join(' · ')}</span>
        </li>
      ))}
    </ul>
  );
}

/** Тарифы меню: кнопка пишет выбор в общую корзину (панель справа обновляется сразу). */
export function SetCards({ compact = true }: { compact?: boolean }) {
  const { sets } = useCatalog();
  const { sel, update } = useCart();
  const d = useData();
  return (
    <div className="grid fixed-2">
      {sets.map((s) => {
        const on = sel.set === s.id;
        return (
          <article key={s.id} className={`card set-card ${on ? 'feat' : ''}`}>
            <EditLink href={`/admin/catalog?s=sets#set-${s.id}`} className="on-card" />
            {s.imageUrl && <img className="set-photo" src={s.imageUrl} alt={s.name} loading="lazy" />}
            <div className="set-body">
              <div className="set-top">
                <h3>{s.name} {s.badge && <span className="badge">{s.badge}</span>}</h3>
                <span className="price">{fmt(s.pricePerGuest)}</span>
              </div>
              <div className="muted small" style={{ marginTop: -6 }}><T ru="за гостя" /></div>
              <p className="muted small">{d(s.description)}</p>
              {compact ? (
                <details className="cart-more">
                  <summary><T ru="Что входит в меню" kk="Мәзірге не кіреді" /></summary>
                  <SetSections set={s} />
                </details>
              ) : (
                <SetSections set={s} />
              )}
              <button className={`btn ${on ? '' : 'btn-chip'}`} aria-pressed={on} style={{ marginTop: 6 }} onClick={() => update({ set: s.id })}>
                {on ? <T ru="✓ Выбрано" /> : s.ctaLabel ? s.ctaLabel : <T ru="Выбрать это меню" kk="Осы мәзірді таңдау" />}
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}

/**
 * «Дополнительно»: услуги из каталога. Три вида (поле mode):
 *  fixed — цена известна, добавляется в расчёт (кнопка «Добавить»);
 *  from — «от N ₸», окончательно индивидуально, в расчёт не входит;
 *  request — стоимость определяет менеджер, в расчёт не входит.
 * Торты на заказ и Decor Studio — контакты. Не привязан к корзине сайта: годится и для анкеты.
 */
const LockIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
);

export function ExtrasView({ addonIds, onToggle, hall }: { addonIds: string[]; onToggle: (id: string) => void; hall?: { id: string; name: string } }) {
  const { addons, halls } = useCatalog();
  const site = useSite();
  const tr = useTr();
  const d = useData();
  const bookable = halls.filter((h) => h.capacity);

  return (
    <div className="grid fixed-3">
      {addons.filter((a) => a.mode !== 'auto').map((a) => {
        const mode = a.mode ?? 'fixed';
        const locked = mode === 'included';
        const on = locked || addonIds.includes(a.id);
        return (
          <div className="card extra" key={a.id}>
            <EditLink href={`/admin/catalog?s=addons#addon-${a.id}`} className="on-card" />
            {a.imageUrl && <img className="extra-photo" src={a.imageUrl} alt={a.name} loading="lazy" />}
            <h3>{d(a.name)}</h3>
            {a.note && <p className="muted small">{d(a.note)}</p>}
            {a.hallPrices && (
              <ul className="extra-prices">
                {bookable.map((h) => (
                  <li key={h.id}><span>{d(h.name)}</span><b>{fmt(addonPrice(a, h.id))}</b></li>
                ))}
              </ul>
            )}
            {(mode === 'fixed' || locked) && !a.hallPrices && <div className="extra-price"><b>{fmt(a.price)}</b></div>}
            {mode === 'from' && <div className="extra-price"><b>{tr('от')} {fmt(a.price)}</b> <span className="muted small">· {tr('индивидуально')}</span></div>}
            {mode === 'request' && <div className="extra-price"><span className="muted small">{tr('Стоимость определяет менеджер')}</span></div>}
            {locked ? (
              <span className="btn btn-locked" aria-disabled="true"><LockIcon /> {tr('Включено')}</span>
            ) : (
              <button type="button" className={`btn ${on ? '' : 'btn-chip'}`} aria-pressed={on} onClick={() => onToggle(a.id)}>
                {on
                  ? (mode === 'fixed' ? tr('✓ Добавлено · {price}', { price: fmt(addonPrice(a, hall?.id)) }) : tr('✓ Добавлено · цену назовёт менеджер'))
                  : a.hallPrices ? tr('+ Добавить для {hall}', { hall: hall ? d(hall.name) : tr('зала') }) : tr('+ Добавить')}
              </button>
            )}
          </div>
        );
      })}
      <div className="card extra">
        <h3><T ru="Торты на заказ" /></h3>
        <p className="muted small"><T ru="По вкусной цене. Подберём и согласуем в WhatsApp." /></p>
        <a className="btn btn-chip" target="_blank" rel="noopener" href={site.wa('Здравствуйте! Хочу узнать про торт на заказ.')}><T ru="Узнать цену" /></a>
      </div>
    </div>
  );
}

/** Блок «Дополнительно» на сайте: работает с общей корзиной. */
export function ExtrasBlock() {
  const { sel, toggleAddon, result } = useCart();
  return <ExtrasView addonIds={sel.addons} onToggle={toggleAddon} hall={result.hall ?? undefined} />;
}

/** Подпись зала из БД («100–228 гостей», «цокольный этаж») на нужном языке. */
export function HallNote({ text }: { text: string }) {
  const d = useData();
  return <>{d(text)}</>;
}

const KNOW = [
  'За столом не более 12 гостей. Расчёт ведётся не менее чем за 80% от заявленного числа гостей.',
  'Блюда и закуски свои приносить нельзя: вся кухня ресторана. Напитки (бар) можно приносить свои.',
  'Оформление выполняют специалисты ресторана (Decor Studio) или письменно согласованные партнёры, согласование за 14 дней.',
];

/** «Важно знать»: короткие правила без условий аванса и времени (они на странице правил). */
export function KnowBlock() {
  return (
    <div className="card know">
      <ul>{KNOW.map((k) => <li key={k}><T ru={k} /></li>)}</ul>
      <div className="btn-row">
        <Link href="/rules/rules" className="btn btn-chip btn-sm"><T ru="Правила проведения мероприятий" /></Link>
        <Link href="/rules/penalties" className="btn btn-chip btn-sm"><T ru="Правила и штрафные санкции" /></Link>
      </div>
    </div>
  );
}

const FAQ: [string, string][] = [
  ['Как забронировать дату?', 'Оставьте заявку на сайте или напишите в WhatsApp: менеджер свяжется с вами, проконсультирует, подтвердит свободную дату и обсудит условия брони.'],
  ['Сколько гостей за одним столом?', 'Не более 12 человек за столом. Каждое дополнительное место оплачивается по цене за гостя.'],
  ['Можно ли принести свои напитки или еду?', 'Блюда и закуски приносить нельзя: вся кухня ресторана. Напитки можно приносить свои. В меню VIP и Luxury напитки без ограничений уже включены.'],
  ['Можно ли пригласить своего декоратора?', 'Оформление выполняют специалисты ресторана (Decor Studio) или письменно согласованные партнёры. Согласование не позднее чем за 14 дней, решение остаётся за администрацией.'],
  ['Что если придёт меньше гостей, чем заявлено?', 'Расчёт производится не менее чем за 80% от заявленного числа гостей. Уменьшить число гостей позднее чем за 14 дней до мероприятия нельзя.'],
  ['Как узнать свободные даты?', 'Свободные даты менеджер подтверждает на консультации: оставьте заявку или напишите в WhatsApp, ответим в течение дня.'],
];

export function Faq() {
  return (
    <div className="faq">
      {FAQ.map(([q, a]) => (
        <details key={q}><summary><T ru={q} /></summary><p><T ru={a} /></p></details>
      ))}
    </div>
  );
}
