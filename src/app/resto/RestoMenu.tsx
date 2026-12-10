'use client';

import { useEffect, useRef, useState } from 'react';
import { Footer, FloatingContact, Header } from '@/components/Chrome';
import { T, useData, useSite, useTr } from '@/components/ctx';
import { groupIcon, Icon } from '@/components/Icons';
import { LINKS } from '@/lib/contact';
import { fmt } from '@/lib/pricing';
import type { RestoGroup, RestoMenuData } from '@/server/resto';

type Tab = 'kitchen' | 'bar';

/** Меню рестобара: вкладки «Кухня» и «Бар», липкий навбар по группам (подсвечивает текущую), позиции с ценами из БД. */
export function RestoMenu({ menu }: { menu: RestoMenuData }) {
  const tr = useTr();
  const d = useData();
  const site = useSite();
  const [tab, setTab] = useState<Tab>('kitchen');
  const [active, setActive] = useState('');
  const nav = useRef<HTMLElement>(null);
  const groups: RestoGroup[] = menu[tab];

  // Высота липкой шапки нужна, чтобы навбар прилипал сразу под ней (на телефоне шапка выше)
  useEffect(() => {
    const set = () => document.documentElement.style.setProperty('--hdr', `${document.querySelector('.header')?.getBoundingClientRect().height ?? 69}px`);
    set();
    window.addEventListener('resize', set);
    return () => window.removeEventListener('resize', set);
  }, []);

  // Подсветка группы, которая сейчас на экране
  useEffect(() => {
    setActive(groups[0]?.id ?? '');
    nav.current?.scrollTo({ left: 0 });
    const els = groups.map((g) => document.getElementById(g.id)).filter((e): e is HTMLElement => !!e);
    if (!('IntersectionObserver' in window) || !els.length) return;
    const seen = new Map<string, number>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) seen.set(e.target.id, e.isIntersecting ? e.boundingClientRect.top : Infinity);
        const cur = [...seen.entries()].filter(([, top]) => top !== Infinity).sort((a, b) => a[1] - b[1])[0];
        if (cur) setActive(cur[0]);
      },
      { rootMargin: '-150px 0px -55% 0px', threshold: 0 },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [groups]);

  // Края навбара затухают только там, где есть что прокручивать
  const fades = () => {
    const n = nav.current;
    if (!n) return;
    n.style.setProperty('--fl', n.scrollLeft > 4 ? '16px' : '0px');
    n.style.setProperty('--fr', n.scrollLeft + n.clientWidth < n.scrollWidth - 4 ? '16px' : '0px');
  };
  useEffect(() => { fades(); window.addEventListener('resize', fades); return () => window.removeEventListener('resize', fades); }, [groups]);

  // Активная кнопка навбара плавно приезжает в центр (только по горизонтали, страницу не двигает)
  useEffect(() => {
    const n = nav.current;
    const el = n?.querySelector<HTMLElement>(`[data-g="${active}"]`);
    if (n && el) n.scrollTo({ left: el.offsetLeft - n.clientWidth / 2 + el.clientWidth / 2, behavior: 'smooth' });
  }, [active]);

  return (
    <div className="page-pad">
      <Header cta={false} />

      <section className="wrap" style={{ paddingTop: 32 }}>
        <h1 className="h2" style={{ fontSize: 40 }}><T ru="Рестобар" kk="Рестобар" /></h1>
        <p className="muted" style={{ marginTop: 8, maxWidth: 680, lineHeight: 1.6 }}>
          <T ru="Меню рестобара Royal Rose: кухня и бар. Цены указаны в тенге за порцию. Банкеты и мероприятия в залах — отдельное меню, оно на странице «Меню»." />
        </p>
        <div className="btn-row" style={{ marginTop: 14, gap: 8 }}>
          <a className="btn btn-chip btn-sm" href={site.instagramResto} target="_blank" rel="noopener"><Icon name="instagram" /> Instagram</a>
          <a className="btn btn-chip btn-sm" href={site.gisResto} target="_blank" rel="noopener"><Icon name="pin" /> <T ru="Рестобар в 2ГИС" /></a>
        </div>
      </section>

      <section className="wrap resto" style={{ paddingTop: 24 }}>
        <div role="tablist" aria-label={tr('Раздел меню')} className="seg-tabs" style={{ ['--i' as string]: tab === 'kitchen' ? 0 : 1 }}>
          <span className="seg-ind" aria-hidden="true" />
          {(['kitchen', 'bar'] as Tab[]).map((t) => (
            <button key={t} role="tab" id={`tab-${t}`} aria-selected={tab === t} aria-controls="resto-panel" onClick={() => setTab(t)}>
              <Icon name={t === 'kitchen' ? 'kitchen' : 'bar'} size={19} />
              {t === 'kitchen' ? tr('Кухня') : tr('Бар')}
            </button>
          ))}
        </div>

        <div className="resto-jump-wrap">
          <nav ref={nav} onScroll={fades} className="resto-jump" aria-label={tr('Группы блюд')}>
          {groups.map((g) => (
            <a key={g.id} data-g={g.id} href={`#${g.id}`} aria-current={active === g.id ? 'true' : undefined}>
              <Icon name={groupIcon(g.name)} size={16} />{d(g.name)}
            </a>
          ))}
          </nav>
        </div>

        <div id="resto-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="resto-groups" key={tab}>
          {groups.map((g, i) => (
            <section key={g.id} id={g.id} className="resto-group" style={{ ['--i' as string]: i }}>
              <h2><span className="resto-ico"><Icon name={groupIcon(g.name)} size={20} /></span>{d(g.name)}</h2>
              <ul>
                {g.items.map((it) => (
                  <li key={it.id}>
                    <span>{it.name}</span>
                    <b>{fmt(it.price)}{it.unit === 'шт' ? ` / ${tr('шт')}` : ''}</b>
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
