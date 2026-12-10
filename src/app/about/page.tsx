import type { Metadata } from 'next';
import Link from 'next/link';
import { getCatalog } from '@/server/catalog';
import { Header, FloatingContact, Footer } from '@/components/Chrome';
import { T } from '@/components/ctx';
import { SetCards, ExtrasBlock, KnowBlock, Faq, HallNote } from '@/components/HomeClient';
import { EditLink } from '@/components/EditLink';
import { Shell } from '@/modules/configurator/Shell';
import { getSite } from '@/server/site';
import { waLinkFor } from '@/lib/site';
import { CONFIG } from '@/lib/config';
import { homeReviews, VIDEO_REVIEW } from '@/lib/reviews';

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
              <a href={waLink()} className="btn btn-white" target="_blank" rel="noopener"><T ru="Написать в WhatsApp" kk="WhatsApp-қа жазу" /></a>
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
        <Shell>
          <section id="sets" className="section">
            <h2 className="h2"><T ru="Меню и цены" kk="Мәзір және бағалар" /> <EditLink href="/admin/catalog?s=sets" label="Изменить тарифы" /></h2>
            <p className="lead sec-head"><T ru="Цена за гостя. За столом до 12 гостей." kk="Бағасы қонаққа. Бір үстелде 12 қонаққа дейін." /></p>
            <SetCards />
          </section>

          <section className="section">
            <div className="row-between sec-head">
              <h2 className="h2" style={{ fontSize: 28 }}><T ru="Дополнительно" kk="Қосымша" /> <EditLink href="/admin/catalog?s=addons" label="Изменить услуги" /></h2>
              <Link href="/menu" style={{ fontWeight: 700 }}><T ru="Подробно о меню →" kk="Мәзір туралы толығырақ →" /></Link>
            </div>
            <ExtrasBlock />
          </section>

          <section id="halls" className="section">
            <h2 className="h2 sec-head"><T ru="Залы" kk="Залдар" /> <EditLink href="/admin/catalog?s=halls" label="Изменить залы" /></h2>
            <div className="grid fixed-3">
              {cat.halls.map((h) => (
                <article key={h.id} className="card" style={{ overflow: 'hidden' }}>
                  {h.imageUrl ? <img src={h.imageUrl} alt={h.name} className="ar-43" style={{ width: '100%', objectFit: 'cover', display: 'block' }} loading="lazy" /> : <div className="ph ar-43" />}
                  <div className="row-between" style={{ padding: '16px 18px', alignItems: 'center' }}>
                    <h3 style={{ fontSize: 18, fontWeight: 800 }}><HallNote text={h.name} /></h3>
                    <span style={{ fontWeight: 700, fontSize: 14 }}><HallNote text={h.note ?? ''} /></span>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section id="rules" className="section">
            <h2 className="h2 sec-head"><T ru="Важно знать" kk="Білу маңызды" /></h2>
            <KnowBlock />
          </section>

          <section className="section">
            <h2 className="h2 sec-head"><T ru="Как забронировать" kk="Қалай брондауға болады" /></h2>
            <div className="grid fixed-3">
              <div className="card step-card"><div className="step-n">1</div><h3><T ru="Посчитайте банкет" kk="Банкетті есептеңіз" /></h3><p className="muted small"><T ru="Меню, гости и допы — сумма сразу." kk="Мәзір, қонақтар және қосымшалар — сома бірден." /></p></div>
              <div className="card step-card"><div className="step-n">2</div><h3><T ru="Согласуйте с менеджером" kk="Менеджермен келісіңіз" /></h3><p className="muted small"><T ru="Менеджер подтвердит дату и детали, пригласит на просмотр зала." kk="Менеджер күн мен бөлшектерді растайды, залды көруге шақырады." /></p></div>
              <div className="card step-card"><div className="step-n">3</div><h3><T ru="Закрепите дату" kk="Күнді бекітіңіз" /></h3><p className="muted small"><T ru="Менеджер обсудит с вами условия брони, после чего дата закрепляется за вами." kk="Менеджер сізбен бронь шарттарын талқылайды, содан кейін күн сізге бекітіледі." /></p></div>
            </div>
          </section>

          <section className="section">
            <div className="row-between sec-head">
              <h2 className="h2"><T ru="Отзывы" kk="Пікірлер" /></h2>
              <a className="muted" style={{ fontWeight: 600 }} href={site.gisReviews} target="_blank" rel="noopener">★ {site.rating} · {site.ratingCount} <T ru="оценок в 2ГИС" /> →</a>
            </div>
            <div className="grid fixed-3">
              {homeReviews.map((r) => (
                <figure key={r.id} className="card review" style={{ margin: 0 }}>
                  <blockquote style={{ margin: '0 0 12px', lineHeight: 1.6 }}>«{r.text}»</blockquote>
                  <small>{r.author}{r.date ? ` · ${r.date}` : ''} · <T ru="отзыв из 2ГИС" /></small>
                </figure>
              ))}
            </div>
            <a className="ph video-review" href={site.gisReviews} target="_blank" rel="noopener">
              <span className="play" aria-hidden="true">▶</span>
              <span><b><T ru="Видеоотзыв гостя" /></b><br /><T ru="смотреть в 2ГИС" /> · {VIDEO_REVIEW.seconds} <T ru="сек" /> · {VIDEO_REVIEW.author}, {VIDEO_REVIEW.date}</span>
            </a>
          </section>

          <section id="faq" className="section hide-present">
            <h2 className="h2 sec-head"><T ru="Частые вопросы" kk="Жиі қойылатын сұрақтар" /></h2>
            <Faq />
          </section>

          <section className="section" style={{ paddingBottom: 40 }}>
            <div className="cta">
              <div>
                <img className="logo-full" src="/royal-rose-logos/rr-full-white.png" alt="Royal Rose" width={148} height={110} />
                <h2><T ru="Посчитайте свой банкет" kk="Банкетіңізді есептеңіз" /></h2>
                <p>{site.address} · {site.hours} · {site.parking}</p>
              </div>
              <div className="btn-row">
                <Link href="/calc" className="btn btn-white"><T ru="Рассчитать банкет" kk="Банкетті есептеу" /></Link>
                <a href={waLink()} className="btn btn-dark2" target="_blank" rel="noopener">WhatsApp</a>
              </div>
            </div>
          </section>
        </Shell>
      </div>

      <Footer />
      <FloatingContact />
    </div>
  );
}
