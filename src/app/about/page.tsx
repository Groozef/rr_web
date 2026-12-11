import type { Metadata } from 'next';
import Link from 'next/link';
import { getCatalog } from '@/server/catalog';
import { Header, FloatingContact, Footer } from '@/components/Chrome';
import { T } from '@/components/ctx';
import { SetsSection, ExtrasSection, HallsSection, RulesSection, HowSection, ReviewsSection, FaqSection, PageTiles } from '@/components/about/Sections';
import { EditLink } from '@/components/EditLink';
import { Shell } from '@/modules/configurator/Shell';
import { getSite } from '@/server/site';
import { waLinkFor } from '@/lib/site';
import { CONFIG } from '@/lib/config';

export const metadata: Metadata = {
  title: 'Меню, цены и залы — Royal Rose, Шымкент',
  description: 'Тарифы Classic, Exclusive, VIP, Luxury, дополнительные услуги, залы до 700 гостей, правила и ответы на вопросы. Банкетный зал Royal Rose в Шымкенте.',
  alternates: { canonical: '/about' },
};

export default async function About() {
  const [cat, site] = await Promise.all([getCatalog(), getSite()]);
  const waLink = (t?: string) => waLinkFor(site.whatsappPhone, t);

  return (
    <div className="page-pad">
      <Header />

      {/* Первый экран: на всю ширину, панель «Ваш банкет» начинается ниже */}
      <section className="wrap" style={{ paddingTop: 20 }}>
        <div className="hero">
          <div className="hero-ph"><T ru="ВИДЕО / ФОТО ЗАЛА С ГОСТЯМИ" /></div>
          <div className="hero-body">
            <h1><T ru={`Банкеты и мероприятия в Royal Rose — до ${CONFIG.maxGuests} гостей`} kk={`Royal Rose-да банкеттер мен іс-шаралар — ${CONFIG.maxGuests} қонаққа дейін`} en={`Banquets and events at Royal Rose — up to ${CONFIG.maxGuests} guests`} /></h1>
            <p><T ru="Выберите меню, посчитайте стоимость за минуту и оставьте заявку: менеджер проконсультирует и подтвердит дату." kk="Мәзірді таңдаңыз, құнын бір минутта есептеңіз және өтінім қалдырыңыз: менеджер кеңес беріп, күнді растайды." /></p>
            <div className="btn-row">
              <Link href="/calc" className="btn"><T ru="Рассчитать банкет" kk="Банкетті есептеу" /></Link>
            </div>
          </div>
        </div>
        <div className="grid g-stats">
          <div className="stat"><b>★ {site.rating}</b><span><T ru="рейтинг в 2ГИС" kk="2ГИС рейтингі" /></span></div>
          <div className="stat"><b>{site.ratingCount}</b><span><T ru="оценок гостей" kk="қонақ бағасы" /></span></div>
          <div className="stat"><b>до {CONFIG.maxGuests}</b><span><T ru="гостей в зале" kk="қонақ залда" /></span></div>
          <div className="stat"><b>10+ <T ru="лет" kk="жыл" /></b><span><T ru="проводим торжества" kk="той өткіземіз" /></span></div>
        </div>
      </section>

      <div className="wrap">
        <div className="mobile-only"><PageTiles /></div>
        <div className="desk-only">
          <Shell>
            <SetsSection />
            <ExtrasSection />
            <HallsSection cat={cat} />
            <RulesSection />
            <HowSection />
            <ReviewsSection site={site} />
            <FaqSection />
            <section className="section" style={{ paddingBottom: 40 }}>
              <div className="cta">
                <div>
                  <img className="logo-full" src="/royal-rose-logos/rr-full-white.png" alt="Royal Rose" width={148} height={110} />
                  <h2><T ru="Посчитайте свой банкет" kk="Банкетіңізді есептеңіз" /></h2>
                  <p>{site.address} · {site.hours} · {site.parking}</p>
                </div>
                <div className="btn-row">
                  <Link href="/calc" className="btn btn-white"><T ru="Рассчитать банкет" kk="Банкетті есептеу" /></Link>
                </div>
              </div>
            </section>
          </Shell>
        </div>
      </div>

      <Footer />
      <FloatingContact />
    </div>
  );
}
