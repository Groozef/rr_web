'use client';

import { useRouter } from 'next/navigation';
import { Logo } from '@/components/Chrome';
import { SetSections } from '@/components/HomeClient';
import { useCatalog } from '@/components/ctx';
import { useCart } from '@/modules/configurator/store';
import { calc, defaultSelection, fmt } from '@/lib/pricing';
import type { Selection } from '@/lib/types';

const time = (iso: string) => new Date(iso).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });

/** Расчёт, которым с клиентом поделились одноразовой ссылкой. Только просмотр, плюс «продолжить в расчёте». */
export function CartSnapshot({ selection, expiresAt }: { selection: Selection; expiresAt: string }) {
  const cat = useCatalog();
  const router = useRouter();
  const { update } = useCart();
  const sel = { ...defaultSelection(cat), ...selection };
  const r = calc(cat, sel);
  const ev = cat.events.find((e) => e.id === sel.ev);

  const open = () => {
    update({ ev: sel.ev, guests: sel.guests, set: sel.set, hall: sel.hall, addons: sel.addons, dishes: sel.dishes });
    router.push('/calc');
  };

  return (
    <main className="wrap" style={{ maxWidth: 720, padding: '40px 20px 60px' }}>
      <Logo />
      <section className="panel" style={{ marginTop: 24 }}>
        <h1>Ваш расчёт банкета</h1>
        <p className="muted small">Персональная ссылка, доступна до {time(expiresAt)}. Другому человеку она не откроется.</p>
        <ul className="cart-list" style={{ gap: 10 }}>
          {ev && <li><span>Мероприятие</span><b>{ev.name}</b><span /></li>}
          <li><span>Гости</span><b>{sel.guests} · {r.tables} столов</b><span /></li>
          <li><span>Зал</span><b>{r.hall?.name}</b><span /></li>
          <li><span>Меню</span><b>{r.set?.name} · {fmt(r.base)}</b><span /></li>
          {r.lines.map((l) => <li key={l.kind + l.id}><span>{l.label}</span><b>{l.request ? 'по запросу' : fmt(l.price)}</b><span /></li>)}
        </ul>
        <div className="cart-total"><span>Итого ≈</span><b>{fmt(r.total)}</b></div>
        {r.set && (
          <details className="cart-more">
            <summary>Что входит в меню {r.set.name}</summary>
            <SetSections set={r.set} />
          </details>
        )}
        <button className="btn" onClick={open}>Продолжить расчёт</button>
      </section>
    </main>
  );
}
