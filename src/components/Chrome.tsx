'use client';

import Link from 'next/link';
import { T, useLang } from './Providers';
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
  return (
    <header className="header">
      <div className="wrap header-in">
        <Logo />
        <nav className="nav" aria-label="Основная навигация">
          <Link href="/#events"><T ru="Мероприятия" kk="Іс-шаралар" /></Link>
          <Link href="/#sets"><T ru="Сеты" kk="Сеттер" /></Link>
          <Link href="/menu"><T ru="Меню" kk="Мәзір" /></Link>
          <Link href="/#halls"><T ru="Залы" kk="Залдар" /></Link>
          <Link href="/#faq"><T ru="Вопросы" kk="Сұрақтар" /></Link>
        </nav>
        <div className="header-actions">
          <button className="lang" aria-pressed={lang === 'ru'} onClick={() => setLang('ru')}>RU</button>
          <button className="lang" aria-pressed={lang === 'kk'} onClick={() => setLang('kk')}>ҚАЗ</button>
          {cta && (
            <Link href="/calc" className="btn btn-sm">
              <T ru="Рассчитать той" kk="Тойды есептеу" />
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
      </div>
      <nav className="social" aria-label="Мы в сети">
        <a href={waLink()} target="_blank" rel="noopener">WhatsApp</a>
        <a href={LINKS.instagram} target="_blank" rel="noopener">Instagram</a>
        <a href={LINKS.gis} target="_blank" rel="noopener">2ГИС</a>
        <a href={LINKS.gisReviews} target="_blank" rel="noopener"><T ru="Отзывы в 2ГИС" kk="2ГИС-тегі пікірлер" /></a>
        <a href={LINKS.instagramResto} target="_blank" rel="noopener">Resto Bar · Instagram</a>
      </nav>
    </footer>
  );
}

export function FloatingContact() {
  return (
    <>
      <a className="fab" href={waLink()} aria-label="Написать в WhatsApp" target="_blank" rel="noopener">
        <span className="fab-tip"><T ru="Свободные даты?" kk="Бос күндер бар ма?" /></span>
        <span className="fab-ico"><WaIcon /></span>
      </a>
      <div className="mbar">
        <Link href="/calc" className="btn"><T ru="Рассчитать той" kk="Тойды есептеу" /></Link>
        <a className="wa" href={waLink()} aria-label="WhatsApp" target="_blank" rel="noopener"><WaIcon size={24} color="#161616" /></a>
      </div>
    </>
  );
}

// Места под способы оплаты. Логотипы брендов добавим файлами, когда подключим эквайринг —
// сейчас текстовые бейджи. Источник списка: server/integrations.ts → PaymentMethodId.
const METHODS = [
  { id: 'visa', label: 'Visa', c: '#1a1f71' },
  { id: 'mastercard', label: 'Mastercard', c: '#eb001b' },
  { id: 'kaspi', label: 'Kaspi', c: '#f14635' },
  { id: 'halyk', label: 'Halyk', c: '#00a651' },
  { id: 'bcc', label: 'БЦК', c: '#0066b3' },
];

export function PaymentMethods({ label = true }: { label?: boolean }) {
  return (
    <div className="pay" aria-label="Способы оплаты">
      {label && <span className="pay-label"><T ru="Оплата:" kk="Төлем:" /></span>}
      {METHODS.map((m) => (
        <span key={m.id} className="pay-chip" style={{ ['--c' as string]: m.c }}>
          <i /> {m.label}
        </span>
      ))}
    </div>
  );
}
