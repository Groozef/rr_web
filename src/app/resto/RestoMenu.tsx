'use client';

import { useState } from 'react';
import { Footer, FloatingContact, Header } from '@/components/Chrome';
import { T, useData, useTr } from '@/components/ctx';
import { LINKS } from '@/lib/contact';
import { fmt } from '@/lib/pricing';
import type { RestoGroup, RestoMenuData } from '@/server/resto';

type Tab = 'kitchen' | 'bar';

/** Меню рестобара: вкладки «Кухня» и «Бар», группы-якоря, позиции с ценами из БД. */
export function RestoMenu({ menu }: { menu: RestoMenuData }) {
  const tr = useTr();
  const d = useData();
  const [tab, setTab] = useState<Tab>('kitchen');
  const groups: RestoGroup[] = menu[tab];

  return (
    <div className="page-pad">
      <Header cta={false} />

      <section className="wrap" style={{ paddingTop: 32 }}>
        <h1 className="h2" style={{ fontSize: 40 }}><T ru="Рестобар" kk="Рестобар" /></h1>
        <p className="muted" style={{ marginTop: 8, maxWidth: 680, lineHeight: 1.6 }}>
          <T ru="Меню рестобара Royal Rose: кухня и бар. Цены указаны в тенге за порцию. Банкеты и мероприятия в залах — отдельное меню, оно на странице «Меню»." />
        </p>
        <div className="btn-row" style={{ marginTop: 14, gap: 8 }}>
          <a className="btn btn-chip btn-sm" href={LINKS.instagramResto} target="_blank" rel="noopener">Instagram</a>
          <a className="btn btn-chip btn-sm" href={LINKS.gisResto} target="_blank" rel="noopener"><T ru="Рестобар в 2ГИС" /></a>
        </div>
      </section>

      <section className="wrap resto" style={{ paddingTop: 24 }}>
        <div role="tablist" aria-label={tr('Раздел меню')} className="chips resto-tabs">
          {(['kitchen', 'bar'] as Tab[]).map((t) => (
            <button key={t} role="tab" id={`tab-${t}`} aria-selected={tab === t} aria-controls="resto-panel" className="chip" aria-pressed={tab === t} onClick={() => setTab(t)}>
              {t === 'kitchen' ? tr('Кухня') : tr('Бар')}
            </button>
          ))}
        </div>

        <nav className="chips resto-jump" aria-label={tr('Группы блюд')}>
          {groups.map((g) => <a key={g.id} className="chip" href={`#${g.id}`}>{d(g.name)}</a>)}
        </nav>

        <div id="resto-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="resto-groups">
          {groups.map((g) => (
            <section key={g.id} id={g.id} className="resto-group">
              <h2>{d(g.name)}</h2>
              <ul>
                {g.items.map((i) => (
                  <li key={i.id}>
                    <span>{i.name}</span>
                    <b>{fmt(i.price)}{i.unit === 'шт' ? ` / ${tr('шт')}` : ''}</b>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <p className="muted small" style={{ marginTop: 24 }}><T ru="Состав и цены могут меняться. Уточняйте у официанта." /></p>
      </section>

      <Footer />
      <FloatingContact />
    </div>
  );
}
