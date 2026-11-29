import Link from 'next/link';
import { getCatalog } from '@/server/catalog';
import { Header, FloatingContact, Footer } from '@/components/Chrome';
import { T } from '@/components/ctx';
import { SetCards, PopularStrip } from '@/components/HomeClient';
import { Shell } from '@/modules/configurator/Shell';
import { BUSINESS, LINKS, waLink } from '@/lib/contact';
import { CONFIG } from '@/lib/config';
import { homeReviews } from '@/lib/reviews';

export default async function Home() {
  const cat = await getCatalog();

  return (
    <div className="page-pad">
      <Header />

      {/* Первый экран: на всю ширину, панель «Ваш той» начинается ниже */}
      <section className="wrap" style={{ paddingTop: 20 }}>
        <div className="hero">
          <div className="hero-ph">ВИДЕО / ФОТО ЗАЛА С ГОСТЯМИ</div>
          <div className="hero-body">
            <h1><T ru={`Той в Royal Rose — до ${CONFIG.maxGuests} гостей`} kk={`Royal Rose-да той — ${CONFIG.maxGuests} қонаққа дейін`} /></h1>
            <p><T ru="Выберите сет, посчитайте стоимость за минуту и узнайте свободные даты." kk="Сетті таңдаңыз, құнын бір минутта есептеңіз және бос күндерді біліңіз." /></p>
            <div className="btn-row">
              <Link href="/calc" className="btn"><T ru="Рассчитать той" kk="Тойды есептеу" /></Link>
              <a href={waLink()} className="btn btn-white" target="_blank" rel="noopener"><T ru="Написать в WhatsApp" kk="WhatsApp-қа жазу" /></a>
            </div>
          </div>
        </div>
        <div className="grid g-stats">
          <div className="stat"><b>★ {BUSINESS.rating}</b><span><T ru="рейтинг в 2ГИС" kk="2ГИС рейтингі" /></span></div>
          <div className="stat"><b>{BUSINESS.ratingCount}</b><span><T ru="оценок гостей" kk="қонақ бағасы" /></span></div>
          <div className="stat"><b>до {CONFIG.maxGuests}</b><span><T ru="гостей в зале" kk="қонақ залда" /></span></div>
          <div className="stat"><b>10+ <T ru="лет" kk="жыл" /></b><span><T ru="проводим торжества" kk="той өткіземіз" /></span></div>
        </div>
      </section>

      <div className="wrap">
        <Shell>
          <section id="sets" className="section">
            <h2 className="h2"><T ru="Сеты на стол" kk="Үстелге арналған сеттер" /></h2>
            <p className="lead sec-head"><T ru="Цена за гостя, всё меню включено. Напитки и спиртное — ваши." kk="Бағасы қонаққа, мәзір түгел кіреді. Сусындар мен алкоголь — сіздікі." /></p>
            <SetCards />
          </section>

          <section className="section-sm">
            <PopularStrip />
          </section>

          <section id="halls" className="section">
            <h2 className="h2 sec-head"><T ru="Залы" kk="Залдар" /></h2>
            <div className="grid fixed-2">
              {cat.halls.map((h) => (
                <article key={h.id} className="card" style={{ overflow: 'hidden' }}>
                  <div className="ph ar-43" />
                  <div className="row-between" style={{ padding: '16px 18px', alignItems: 'center' }}>
                    <h3 style={{ fontSize: 18, fontWeight: 800 }}>{h.name}</h3>
                    <span style={{ fontWeight: 700, fontSize: 14 }}>{h.note}</span>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="section">
            <h2 className="h2 sec-head"><T ru="Как забронировать" kk="Қалай брондауға болады" /></h2>
            <div className="grid fixed-3">
              <div className="card step-card"><div className="step-n">1</div><h3><T ru="Посчитайте той" kk="Тойды есептеңіз" /></h3><p className="muted small"><T ru="Сет, гости и допы — сумма сразу." kk="Сет, қонақтар және қосымшалар — сома бірден." /></p></div>
              <div className="card step-card"><div className="step-n">2</div><h3><T ru="Посмотрите зал" kk="Залды көріңіз" /></h3><p className="muted small"><T ru="Менеджер пригласит на просмотр и дегустацию." kk="Менеджер көруге және дәм татуға шақырады." /></p></div>
              <div className="card step-card">
                <div className="step-n">3</div><h3><T ru="Закрепите дату" kk="Күнді бекітіңіз" /></h3>
                <p className="muted small"><T ru="Предоплата — и дата ваша." kk="Алдын ала төлем — және күн сіздікі." /> [Условия]</p>
                <p className="muted small" style={{ marginTop: 8 }}>{CONFIG.paymentNote}</p>
              </div>
            </div>
          </section>

          <section className="section">
            <div className="row-between sec-head">
              <h2 className="h2"><T ru="Отзывы" kk="Пікірлер" /></h2>
              <a className="muted" style={{ fontWeight: 600 }} href={LINKS.gisReviews} target="_blank" rel="noopener">★ {BUSINESS.rating} · {BUSINESS.ratingCount} оценок в 2ГИС →</a>
            </div>
            <div className="grid fixed-3">
              {homeReviews.map((r) => (
                <figure key={r.id} className="card review" style={{ margin: 0 }}>
                  <blockquote style={{ margin: '0 0 12px', lineHeight: 1.6 }}>«{r.text}»</blockquote>
                  <small>{r.author} · отзыв из 2ГИС</small>
                </figure>
              ))}
            </div>
            <div className="ph" style={{ borderRadius: 22, minHeight: 120, marginTop: 12 }}>ВИДЕО-ОТЗЫВ</div>
          </section>

          <section id="faq" className="section hide-present">
            <h2 className="h2 sec-head"><T ru="Частые вопросы" kk="Жиі қойылатын сұрақтар" /></h2>
            <div className="faq">
              <details><summary>Какая предоплата и когда вносить остаток?</summary><p>[Условия предоплаты]</p></details>
              <details><summary>Сколько гостей за одним столом?</summary><p>За одним столом — 12 гостей.</p></details>
              <details><summary>Можно ли свои напитки?</summary><p>Да, в сетах всё меню включено, напитки и спиртное — ваши. [Уточнить сбор]</p></details>
              <details><summary>Как узнать свободные даты?</summary><p>Выберите дату в календаре при оформлении или напишите в WhatsApp — ответим в течение дня.</p></details>
            </div>
          </section>

          <section className="section" style={{ paddingBottom: 40 }}>
            <div className="cta">
              <div>
                <img className="logo-full" src="/royal-rose-logos/rr-full-white.png" alt="Royal Rose" width={148} height={110} />
                <h2><T ru="Посчитайте свой той" kk="Тойыңызды есептеңіз" /></h2>
                <p>{BUSINESS.address} · {BUSINESS.hours} · {BUSINESS.parking}</p>
              </div>
              <div className="btn-row">
                <Link href="/calc" className="btn btn-white"><T ru="Рассчитать той" kk="Тойды есептеу" /></Link>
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
