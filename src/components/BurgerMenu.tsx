'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { LANGS, T, useLang, useSite, useTr } from './ctx';

const LINKS: { href: string; ru: string; kk: string; sub?: string }[] = [
  { href: '/', ru: 'Рассчитать банкет', kk: 'Банкетті есептеу' },
  { href: '/prices', ru: 'Меню и цены', kk: 'Мәзір және бағалар' },
  { href: '/halls', ru: 'Залы', kk: 'Залдар' },
  { href: '/menu', ru: 'Подробное меню', kk: 'Толық мәзір' },
  { href: '/kyz-uzatu', ru: 'Қыз ұзату', kk: 'Қыз ұзату' },
  { href: '/resto', ru: 'Рестобар', kk: 'Рестобар' },
  { href: '/reviews', ru: 'Отзывы', kk: 'Пікірлер' },
  { href: '/faq', ru: 'Вопросы и правила', kk: 'Сұрақтар мен ережелер' },
];

/** Меню-бургер для телефонов и планшетов: все разделы сайта отдельными страницами, язык и связь. */
export function BurgerMenu() {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const { lang, setLang } = useLang();
  const site = useSite();
  const tr = useTr();

  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', k);
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [open]);

  return (
    <>
      <button type="button" className="burger" aria-label={tr('Меню')} aria-expanded={open} onClick={() => setOpen(true)}>
        <span /><span /><span />
      </button>
      {open && (
        <div className="mnav" role="dialog" aria-modal="true" aria-label={tr('Меню')}>
          <div className="mnav-top">
            <b>Royal Rose</b>
            <button type="button" className="mnav-close" aria-label={tr('Закрыть')} onClick={() => setOpen(false)}>✕</button>
          </div>
          <nav className="mnav-links">
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} aria-current={path === l.href ? 'page' : undefined}><T ru={l.ru} kk={l.kk} /></Link>
            ))}
          </nav>
          <div className="mnav-foot">
            <div className="mnav-lang">
              {LANGS.map((l) => <button key={l.id} type="button" className="lang" aria-pressed={lang === l.id} onClick={() => setLang(l.id)}>{l.label}</button>)}
            </div>
            <Link href="/" className="btn"><T ru="Рассчитать банкет" kk="Банкетті есептеу" /></Link>
            <a className="btn btn-chip" href={site.wa()} target="_blank" rel="noopener">WhatsApp</a>
            <div className="muted small">{site.address}<br />{site.hours}</div>
          </div>
        </div>
      )}
    </>
  );
}
