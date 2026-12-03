import Link from 'next/link';
import { getCatalog } from '@/server/catalog';
import { Header, FloatingContact, Footer } from '@/components/Chrome';
import { T } from '@/components/ctx';
import { SetCards, ExtrasBlock } from '@/components/HomeClient';
import { Shell } from '@/modules/configurator/Shell';
import { BUSINESS, LINKS, waLink } from '@/lib/contact';
import { CONFIG } from '@/lib/config';
import { homeReviews } from '@/lib/reviews';

export default async function Home() {
  const cat = await getCatalog();

  return (
    <div className="page-pad">
      <Header />

      {/* Первый экран: на всю ширину, панель «Ваш банкет» начинается ниже */}
      <section className="wrap" style={{ paddingTop: 20 }}>
        <div className="hero">
          <div className="hero-ph">ВИДЕО / ФОТО ЗАЛА С ГОСТЯМИ</div>
          <div className="hero-body">
            <h1><T ru={`Банкеты и мероприятия в Royal Rose — до ${CONFIG.maxGuests} гостей`} kk={`Royal Rose-да банкеттер мен іс-шаралар — ${CONFIG.maxGuests} қонаққа дейін`} /></h1>
            <p><T ru="Выберите меню, посчитайте стоимость за минуту и узнайте свободные даты." kk="Мәзірді таңдаңыз, құнын бір минутта есептеңіз және бос күндерді біліңіз." /></p>
            <div className="btn-row">
              <Link href="/calc" className="btn"><T ru="Рассчитать банкет" kk="Банкетті есептеу" /></Link>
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
            <h2 className="h2"><T ru="Меню и цены" kk="Мәзір және бағалар" /></h2>
            <p className="lead sec-head"><T ru="Цена за гостя. За столом до 12 гостей, свои продукты и напитки приносить нельзя." kk="Бағасы қонаққа. Бір үстелде 12 қонаққа дейін, өз тағамдарыңыз бен сусындарыңызды әкелуге болмайды." /></p>
            <SetCards />
          </section>

          <section className="section">
            <div className="row-between sec-head">
              <h2 className="h2" style={{ fontSize: 28 }}><T ru="Дополнительно" kk="Қосымша" /></h2>
              <Link href="/menu" style={{ fontWeight: 700 }}><T ru="Подробно о меню →" kk="Мәзір туралы толығырақ →" /></Link>
            </div>
            <ExtrasBlock />
          </section>

          <section id="halls" className="section">
            <h2 className="h2 sec-head"><T ru="Залы" kk="Залдар" /></h2>
            <div className="grid fixed-3">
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

          <section id="rules" className="section">
            <h2 className="h2 sec-head"><T ru="Важно знать" kk="Білу маңызды" /></h2>
            <div className="card know">
              <ul>
                <li><b>Аванс 50%.</b> Бронь вступает в силу после внесения аванса (гарантийного взноса). При отмене он не возвращается.</li>
                <li><b>За столом не более 12 гостей.</b> Расчёт ведётся не менее чем за 80% от заявленного числа гостей.</li>
                <li><b>Свои продукты и напитки нельзя.</b> Запрещено проносить еду, напитки, кальян и пиротехнику.</li>
                <li><b>Оформление</b> выполняют специалисты ресторана (Decor Studio) или письменно согласованные партнёры, согласование за 14 дней.</li>
                <li><b>Время работы:</b> {BUSINESS.hours.replace('ежедневно ', '')}. За превышение времени — 20 000 ₸ за каждые 10 минут.</li>
              </ul>
              <div className="btn-row">
                <Link href="/rules/rules" className="btn btn-chip btn-sm">Правила проведения мероприятий</Link>
                <Link href="/rules/penalties" className="btn btn-chip btn-sm">Правила и штрафные санкции</Link>
              </div>
            </div>
          </section>

          <section className="section">
            <h2 className="h2 sec-head"><T ru="Как забронировать" kk="Қалай брондауға болады" /></h2>
            <div className="grid fixed-3">
              <div className="card step-card"><div className="step-n">1</div><h3><T ru="Посчитайте банкет" kk="Банкетті есептеңіз" /></h3><p className="muted small"><T ru="Меню, гости и допы — сумма сразу." kk="Мәзір, қонақтар және қосымшалар — сома бірден." /></p></div>
              <div className="card step-card"><div className="step-n">2</div><h3><T ru="Согласуйте с менеджером" kk="Менеджермен келісіңіз" /></h3><p className="muted small"><T ru="Менеджер подтвердит дату и детали, пригласит на просмотр зала." kk="Менеджер күн мен бөлшектерді растайды, залды көруге шақырады." /></p></div>
              <div className="card step-card"><div className="step-n">3</div><h3><T ru="Внесите аванс 50%" kk="50% аванс төлеңіз" /></h3><p className="muted small"><T ru="Дата закрепляется после аванса. Сроки и условия — в правилах." kk="Күн аванстан кейін бекітіледі. Мерзімдер мен шарттар — ережелерде." /></p></div>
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
              <details><summary>Какой аванс и когда вносить остаток?</summary><p>Бронь вступает в силу после внесения аванса: 50% от сметной стоимости. Остаток и окончательный расчёт вносятся в сроки, указанные в <Link href="/rules/rules" style={{ textDecoration: 'underline' }}>правилах проведения мероприятий</Link>.</p></details>
              <details><summary>Вернут ли аванс, если мероприятие отменится?</summary><p>Нет, гарантийный взнос не возвращается. Перенос даты возможен по условиям из правил. Подробности и размеры неустойки при поздней отмене — в <Link href="/rules/rules" style={{ textDecoration: 'underline' }}>правилах</Link>.</p></details>
              <details><summary>Сколько гостей за одним столом?</summary><p>Не более 12 человек за столом. Каждое дополнительное место оплачивается по цене за гостя.</p></details>
              <details><summary>Можно ли принести свои напитки или еду?</summary><p>Нет. Запрещено проносить в зал любые продукты и напитки, кальян и пиротехнику. За нарушение предусмотрен штраф 300 000 ₸ и удаление. В меню VIP и Luxury напитки без ограничений уже включены.</p></details>
              <details><summary>Можно ли пригласить своего декоратора?</summary><p>Оформление выполняют специалисты ресторана (Decor Studio) или письменно согласованные партнёры. Согласование не позднее чем за 14 дней, решение остаётся за администрацией.</p></details>
              <details><summary>Что если придёт меньше гостей, чем заявлено?</summary><p>Расчёт производится не менее чем за 80% от заявленного числа гостей. Уменьшить число гостей позднее чем за 14 дней до мероприятия нельзя.</p></details>
              <details><summary>Как узнать свободные даты?</summary><p>Выберите дату в календаре при оформлении или напишите в WhatsApp: ответим в течение дня. Окончательно дату подтверждает менеджер.</p></details>
            </div>
          </section>

          <section className="section" style={{ paddingBottom: 40 }}>
            <div className="cta">
              <div>
                <img className="logo-full" src="/royal-rose-logos/rr-full-white.png" alt="Royal Rose" width={148} height={110} />
                <h2><T ru="Посчитайте свой банкет" kk="Банкетіңізді есептеңіз" /></h2>
                <p>{BUSINESS.address} · {BUSINESS.hours} · {BUSINESS.parking}</p>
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
