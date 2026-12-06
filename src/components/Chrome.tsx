'use client';

import Link from 'next/link';
import { LANGS, T, useLang, useTr } from './ctx';
import { useCart } from '@/modules/configurator/store';
import { BUSINESS, LINKS, waLink } from '@/lib/contact';

const WaIcon = ({ size = 28, color = '#fff' }: { size?: number; color?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" aria-hidden="true">
    <path d="M4 20l1.3-3.9A8.5 8.5 0 1 1 8 19z" />
    <path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.6-2-1-1 .8a5 5 0 0 1-2.7-2.7l.8-1-1-2z" />
  </svg>
);
export { WaIcon };

export function Logo() {
  return (
    <Link href="/" className="logo" aria-label="Royal Rose — на главную">
      <span className="logo-mark">
        <img src="/royal-rose-logos/rr-mono-white.png" alt="" width={26} height={24} />
      </span>
      <img className="logo-text" src="/royal-rose-logos/rr-text-black.png" alt="Royal Rose" width={120} height={20} />
    </Link>
  );
}

export function Header({ cta = true }: { cta?: boolean }) {
  const { lang, setLang } = useLang();
  const { present, togglePresent } = useCart();
  return (
    <header className="header">
      <div className="wrap header-in">
        <Logo />
        <nav className="nav" aria-label="Основная навигация">
          <Link href="/#sets"><T ru="Цены" kk="Бағалар" /></Link>
          <Link href="/menu"><T ru="Меню" kk="Мәзір" /></Link>
          <Link href="/resto"><T ru="Рестобар" kk="Рестобар" /></Link>
          <Link href="/#halls"><T ru="Залы" kk="Залдар" /></Link>
          <Link href="/#faq"><T ru="Вопросы" kk="Сұрақтар" /></Link>
        </nav>
        <div className="header-actions">
          {LANGS.map((l) => (
            <button key={l.id} className="lang" aria-pressed={lang === l.id} onClick={() => setLang(l.id)}>{l.label}</button>
          ))}
          <button className="present-toggle" aria-pressed={present} onClick={togglePresent} aria-label="Режим презентации для менеджера" title="Режим презентации">▭</button>
          {cta && (
            <Link href="/calc" className="btn btn-sm">
              <T ru="Рассчитать банкет" kk="Банкетті есептеу" />
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="wrap footer">
      <div>
        <b>Royal Rose</b>
        <div className="muted small">{BUSINESS.address} · {BUSINESS.hours}</div>
        <div className="muted small"><T ru="Бронь и информация" />: <a href={`tel:${BUSINESS.reservePhone.replace(/\s/g, '')}`}>{BUSINESS.reservePhone}</a> · WhatsApp {BUSINESS.whatsappPhone}</div>
      </div>
      <nav className="social" aria-label="Мы в сети">
        <a href={waLink()} target="_blank" rel="noopener">WhatsApp</a>
        <a href={LINKS.instagram} target="_blank" rel="noopener">Instagram</a>
        <a href={LINKS.gis} target="_blank" rel="noopener">2ГИС</a>
        <a href={LINKS.gisReviews} target="_blank" rel="noopener"><T ru="Отзывы в 2ГИС" kk="2ГИС-тегі пікірлер" /></a>
        <a href={LINKS.instagramResto} target="_blank" rel="noopener"><T ru="Бар · Instagram" /></a>
      </nav>
      <nav className="footer-legal" aria-label="Правила">
        <Link href="/rules/rules"><T ru="Правила проведения мероприятий" kk="Іс-шараларды өткізу ережелері" /></Link>
        <Link href="/rules/penalties"><T ru="Правила и штрафные санкции" kk="Ережелер мен айыппұлдар" /></Link>
        <Link href="/rules/penalties-kk">Қазақша</Link>
        <Link href="/rules/privacy"><T ru="Политика конфиденциальности" kk="Құпиялылық саясаты" /></Link>
      </nav>
    </footer>
  );
}

// Плавающая кнопка WhatsApp (десктоп). На телефоне WhatsApp живёт в нижней плашке корзины (MobileCart).
export function FloatingContact() {
  return (
    <a className="fab" href={waLink()} aria-label="Написать в WhatsApp" target="_blank" rel="noopener">
      <span className="fab-tip"><T ru="Свободные даты?" kk="Бос күндер бар ма?" /></span>
      <span className="fab-ico"><WaIcon /></span>
    </a>
  );
}
