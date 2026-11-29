import Link from 'next/link';
import { getCatalog } from '@/server/catalog';
import { Header, FloatingContact, Footer, PaymentMethods } from '@/components/Chrome';
import { T } from '@/components/Providers';
import { BUSINESS, LINKS, waLink } from '@/lib/contact';
import { homeReviews } from '@/lib/reviews';
import { fmt } from '@/lib/pricing';

export default async function Home() {
  const cat = await getCatalog();
  const popular = cat.dishes.filter((d) => d.popular);

  return (
    <div className="page-pad">
      <Header />

      <section className="wrap" style={{ paddingTop: 20 }}>
        <div className="hero">
          <div className="hero-ph">ВИДЕО / ФОТО ЗАЛА С ГОСТЯМИ</div>
          <div className="hero-body">
            <h1><T ru="Той в Royal Rose — до 1000 гостей" kk="Royal Rose-да той — 1000 қонаққа дейін" /></h1>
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
          <div className="stat"><b>до 1000</b><span><T ru="гостей в зале" kk="қонақ залда" /></span></div>
          <div className="stat"><b>10+ <T ru="лет" kk="жыл" /></b><span><T ru="проводим торжества" kk="той өткіземіз" /></span></div>
        </div>
      </section>

      <section id="events" className="wrap section">
        <h2 className="h2"><T ru="Какой у вас той?" kk="Сізде қандай той?" /></h2>
        <p className="lead sec-head"><T ru="Нажмите — конструктор откроется уже под ваше мероприятие." kk="Басыңыз — конструктор сіздің іс-шараңызға бейімделіп ашылады." /></p>
        <div className="grid g-events">
          {cat.events.map((e) => (
            <Link key={e.id} className="event-card" href={e.id === 'kyz' ? '/kyz-uzatu' : `/calc?event=${e.id}`}>
              <b><T ru={e.name} kk={e.nameKk} /></b>
              <span aria-hidden="true">→</span>
            </Link>
          ))}
        </div>
      </section>

      <section id="sets" className="wrap section">
        <h2 className="h2"><T ru="Сеты на стол" kk="Үстелге арналған сеттер" /></h2>
        <p className="lead sec-head"><T ru="Цена за гостя, всё меню включено. Напитки и спиртное — ваши." kk="Бағасы қонаққа, мәзір түгел кіреді. Сусындар мен алкоголь — сіздікі." /></p>
        <div className="grid g-sets">
          {cat.sets.map((s, i) => (
            <article key={s.id} className={`card set-card ${s.badge ? 'feat' : ''}`}>
              <div className="ph ar-169">ФОТО СТОЛА</div>
              <div className="set-body">
                <div className="set-top">
                  <h3>{s.name} {s.badge && <span className="badge">{s.badge}</span>}</h3>
                  <span className="price">от {fmt(s.pricePerGuest)}</span>
                </div>
                <p className="muted small">{s.description} [Состав]</p>
                <Link href={`/calc?set=${s.id}`} className={`btn ${i === 0 ? 'btn-chip' : ''}`} style={{ marginTop: 6 }}>
                  <T ru="Посчитать с этим сетом" kk="Осы сетпен есептеу" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="wrap section-sm">
        <div className="row-between" style={{ marginBottom: 16 }}>
          <h2 className="h2" style={{ fontSize: 28 }}><T ru="Часто докупают к сету" kk="Сетке жиі қосады" /></h2>
          <Link href="/menu" style={{ fontWeight: 700 }}><T ru="Всё меню →" kk="Бүкіл мәзір →" /></Link>
        </div>
        <div className="grid g-mini">
          {popular.map((d) => (
            <Link key={d.id} href="/menu" className="mini">
              <span className="ph ar-11" />
              <span className="mini-body">
                <b>{d.name}</b>
                <span className="mini-foot"><span>{fmt(d.pricePerTable)} / стол</span><span className="plus">+</span></span>
              </span>
            </Link>
          ))}
        </div>
        <p className="muted" style={{ marginTop: 10, fontSize: 13 }}>Демо-цены.</p>
      </section>

      <section id="halls" className="wrap section">
        <h2 className="h2 sec-head"><T ru="Залы" kk="Залдар" /></h2>
        <div className="grid g-3">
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

      <section className="wrap section">
        <h2 className="h2 sec-head"><T ru="Как забронировать" kk="Қалай брондауға болады" /></h2>
        <div className="grid g-3">
          <div className="card step-card"><div className="step-n">1</div><h3><T ru="Посчитайте той" kk="Тойды есептеңіз" /></h3><p className="muted small"><T ru="Сет, гости и допы — сумма сразу." kk="Сет, қонақтар және қосымшалар — сома бірден." /></p></div>
          <div className="card step-card"><div className="step-n">2</div><h3><T ru="Посмотрите зал" kk="Залды көріңіз" /></h3><p className="muted small"><T ru="Менеджер пригласит на просмотр и дегустацию." kk="Менеджер көруге және дәм татуға шақырады." /></p></div>
          <div className="card step-card">
            <div className="step-n">3</div><h3><T ru="Закрепите дату" kk="Күнді бекітіңіз" /></h3>
            <p className="muted small" style={{ marginBottom: 12 }}><T ru="Предоплата — и дата ваша." kk="Алдын ала төлем — және күн сіздікі." /> [Условия]</p>
            <PaymentMethods />
          </div>
        </div>
      </section>

      <section className="wrap section">
        <div className="row-between sec-head">
          <h2 className="h2"><T ru="Отзывы" kk="Пікірлер" /></h2>
          <a className="muted" style={{ fontWeight: 600 }} href={LINKS.gisReviews} target="_blank" rel="noopener">★ {BUSINESS.rating} · {BUSINESS.ratingCount} оценок в 2ГИС →</a>
        </div>
        <div className="grid g-3">
          {homeReviews.map((r) => (
            <figure key={r.id} className="card review" style={{ margin: 0 }}>
              <blockquote style={{ margin: '0 0 12px', lineHeight: 1.6 }}>«{r.text}»</blockquote>
              <small>{r.author} · отзыв из 2ГИС</small>
            </figure>
          ))}
        </div>
        <div className="ph" style={{ borderRadius: 22, minHeight: 120, marginTop: 12 }}>ВИДЕО-ОТЗЫВ</div>
      </section>

      <section id="faq" className="wrap section">
        <h2 className="h2 sec-head"><T ru="Частые вопросы" kk="Жиі қойылатын сұрақтар" /></h2>
        <div className="faq">
          <details><summary>Какая предоплата и когда вносить остаток?</summary><p>[Условия предоплаты]</p></details>
          <details><summary>Сколько гостей за одним столом?</summary><p>За одним столом — 12 гостей.</p></details>
          <details><summary>Можно ли свои напитки?</summary><p>Да, в сетах всё меню включено, напитки и спиртное — ваши. [Уточнить сбор]</p></details>
          <details><summary>Как узнать свободные даты?</summary><p>Напишите в WhatsApp или оставьте заявку в конструкторе — ответим в течение дня.</p></details>
        </div>
      </section>

      <section className="wrap section" style={{ paddingBottom: 40 }}>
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

      <Footer />
      <FloatingContact />
    </div>
  );
}
