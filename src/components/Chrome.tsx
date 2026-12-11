'use client';

import Link from 'next/link';
import { LANGS, T, useAdmin, useLang, useSite, useTr } from './ctx';
import { useCart } from '@/modules/configurator/store';
import { EditLink } from './EditLink';
import { BurgerMenu } from './BurgerMenu';

const WaIcon = ({ size = 28, color = '#fff' }: { size?: number; color?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" aria-hidden="true">
    <path d="M4 20l1.3-3.9A8.5 8.5 0 1 1 8 19z" />
    <path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.6-2-1-1 .8a5 5 0 0 1-2.7-2.7l.8-1-1-2z" />
  </svg>
);
export { WaIcon };

export function Logo() {
  const { logoUrl } = useSite();
  return (
    <Link href="/" className="logo" aria-label="Royal Rose — на главную">
      {logoUrl ? (
        <img className="logo-custom" src={logoUrl} alt="Royal Rose" style={{ height: 36, width: 'auto', maxWidth: 200 }} />
      ) : (
        <>
          <span className="logo-mark">
            <img src="/royal-rose-logos/rr-mono-white.png" alt="" width={26} height={24} />
          </span>
          <img className="logo-text" src="/royal-rose-logos/rr-text-black.png" alt="Royal Rose" width={120} height={20} />
        </>
      )}
    </Link>
  );
}

export function Header({ cta = true }: { cta?: boolean }) {
  const { lang, setLang } = useLang();
  const { present, togglePresent } = useCart();
  const admin = useAdmin();
  return (
    <header className="header">
      <div className="wrap header-in">
        <Logo />
        <nav className="nav" aria-label="Основная навигация">
          <Link href="/prices"><T ru="Цены" kk="Бағалар" /></Link>
          <Link href="/resto"><T ru="Рестобар" kk="Рестобар" /></Link>
          <Link href="/halls"><T ru="Залы" kk="Залдар" /></Link>
          <Link href="/faq"><T ru="Вопросы" kk="Сұрақтар" /></Link>
        </nav>
        <div className="header-actions">
          <select className="lang-sel" value={lang} onChange={(e) => setLang(e.target.value as typeof lang)} aria-label="Язык / Тіл / Language">
            {LANGS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
          </select>
          {LANGS.map((l) => (
            <button key={l.id} className="lang" aria-pressed={lang === l.id} onClick={() => setLang(l.id)}>{l.label}</button>
          ))}
          {(admin || present) && <button className="present-toggle" aria-pressed={present} onClick={togglePresent} aria-label="Режим презентации для менеджера" title="Режим презентации">▭</button>}
          {cta && (
            <Link href="/calc" className="btn btn-sm">
              <T ru="Рассчитать банкет" kk="Банкетті есептеу" />
            </Link>
          )}
          <BurgerMenu />
        </div>
      </div>
    </header>
  );
}

export function Footer() {
  const site = useSite();
  return (
    <footer className="wrap footer">
      <div>
        <b>Royal Rose</b> <EditLink href="/admin/site" label="Изменить контакты" />
        <div className="muted small">{site.address} · {site.hours}</div>
        <div className="muted small">WhatsApp {site.whatsappPhone}{site.email && <> · <a href={`mailto:${site.email}`}>{site.email}</a></>}</div>
      </div>
      <nav className="social" aria-label="Мы в сети">
        <a href={site.wa()} target="_blank" rel="noopener">WhatsApp</a>
        <a href={site.instagram} target="_blank" rel="noopener">Instagram</a>
        <a href={site.gis} target="_blank" rel="noopener">2ГИС</a>
        <a href={site.gisReviews} target="_blank" rel="noopener"><T ru="Отзывы в 2ГИС" kk="2ГИС-тегі пікірлер" /></a>
        <a href={site.instagramResto} target="_blank" rel="noopener"><T ru="Бар · Instagram" /></a>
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
  const site = useSite();
  return (
    <a className="fab" href={site.wa()} aria-label="Написать в WhatsApp" target="_blank" rel="noopener">
      <span className="fab-tip"><T ru="Свободные даты?" kk="Бос күндер бар ма?" /></span>
      <span className="fab-ico"><WaIcon /></span>
    </a>
  );
}
