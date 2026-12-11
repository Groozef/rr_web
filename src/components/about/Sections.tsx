import Link from 'next/link';
import { T } from '@/components/ctx';
import { SetCards, ExtrasBlock, KnowBlock, Faq, HallNote } from '@/components/HomeClient';
import { EditLink } from '@/components/EditLink';
import { homeReviews, VIDEO_REVIEW } from '@/lib/reviews';
import type { Catalog } from '@/lib/types';
import type { SiteSettings } from '@/lib/site';

/** Блоки лендинга. Каждый используется и на длинной странице /about (компьютер), и на своей странице (телефон, меню-бургер). */

export function SetsSection() {
  return (
    <section id="sets" className="section">
      <h2 className="h2"><T ru="Меню и цены" kk="Мәзір және бағалар" /> <EditLink href="/admin/catalog?s=sets" label="Изменить тарифы" /></h2>
      <p className="lead sec-head"><T ru="Цена за гостя. За столом до 12 гостей." kk="Бағасы қонаққа. Бір үстелде 12 қонаққа дейін." /></p>
      <SetCards />
    </section>
  );
}

export function ExtrasSection() {
  return (
    <section id="extras" className="section">
      <div className="row-between sec-head">
        <h2 className="h2 h2-sm"><T ru="Дополнительно" kk="Қосымша" /> <EditLink href="/admin/catalog?s=addons" label="Изменить услуги" /></h2>
      </div>
      <ExtrasBlock />
      <div style={{ marginTop: 18 }}><Link href="/" className="btn"><T ru="Рассчитать и оставить заявку" kk="Есептеп, өтінім қалдыру" /></Link></div>
    </section>
  );
}

export function HallsSection({ cat }: { cat: Catalog }) {
  return (
    <section id="halls" className="section">
      <h2 className="h2 sec-head"><T ru="Залы" kk="Залдар" /> <EditLink href="/admin/catalog?s=halls" label="Изменить залы" /></h2>
      <div className="grid fixed-3 halls-grid">
        {cat.halls.map((h) => (
          <article key={h.id} className="card hall-card" style={{ overflow: 'hidden' }}>
            {h.imageUrl ? <img src={h.imageUrl} alt={h.name} className="ar-43" style={{ width: '100%', objectFit: 'cover', display: 'block' }} loading="lazy" /> : <div className="ph ar-43" />}
            <div className="row-between" style={{ padding: '16px 18px', alignItems: 'center' }}>
              <h3 style={{ fontSize: 18, fontWeight: 800 }}><HallNote text={h.name} /></h3>
              <span style={{ fontWeight: 700, fontSize: 14 }}><HallNote text={h.note ?? ''} /></span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function RulesSection() {
  return (
    <section id="rules" className="section">
      <h2 className="h2 sec-head"><T ru="Важно знать" kk="Білу маңызды" /></h2>
      <KnowBlock />
    </section>
  );
}

export function HowSection() {
  return (
    <section className="section">
      <h2 className="h2 sec-head"><T ru="Как забронировать" kk="Қалай брондауға болады" /></h2>
      <div className="grid fixed-3">
        <div className="card step-card"><div className="step-n">1</div><h3><T ru="Посчитайте банкет" kk="Банкетті есептеңіз" /></h3><p className="muted small"><T ru="Меню, гости и допы — сумма сразу." kk="Мәзір, қонақтар және қосымшалар — сома бірден." /></p></div>
        <div className="card step-card"><div className="step-n">2</div><h3><T ru="Согласуйте с менеджером" kk="Менеджермен келісіңіз" /></h3><p className="muted small"><T ru="Менеджер подтвердит дату и детали, пригласит на просмотр зала." kk="Менеджер күн мен бөлшектерді растайды, залды көруге шақырады." /></p></div>
        <div className="card step-card"><div className="step-n">3</div><h3><T ru="Закрепите дату" kk="Күнді бекітіңіз" /></h3><p className="muted small"><T ru="Менеджер обсудит с вами условия брони, после чего дата закрепляется за вами." kk="Менеджер сізбен бронь шарттарын талқылайды, содан кейін күн сізге бекітіледі." /></p></div>
      </div>
    </section>
  );
}

export function ReviewsSection({ site }: { site: SiteSettings }) {
  return (
    <section id="reviews" className="section">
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
  );
}

export function FaqSection() {
  return (
    <section id="faq" className="section hide-present">
      <h2 className="h2 sec-head"><T ru="Частые вопросы" kk="Жиі қойылатын сұрақтар" /></h2>
      <Faq />
    </section>
  );
}

/** Плитки-ссылки на отдельные страницы: на телефоне заменяют длинный лендинг. */
export function PageTiles() {
  const tiles: [string, string, string, string][] = [
    ['/prices', 'Меню и цены', 'Мәзір және бағалар', 'Тарифы и дополнительные услуги'],
    ['/halls', 'Залы', 'Залдар', 'Малый, большой зал и лаундж-бар'],
    ['/reviews', 'Отзывы', 'Пікірлер', 'Что говорят гости'],
    ['/faq', 'Вопросы и правила', 'Сұрақтар мен ережелер', 'Как забронировать, что важно знать'],
  ];
  return (
    <>
    <div className="tiles">
      {tiles.map(([href, ru, kk, sub]) => (
        <Link key={href} href={href} className="tile"><b><T ru={ru} kk={kk} /></b><span className="muted small"><T ru={sub} /></span></Link>
      ))}
    </div>
    <div className="tiles-cta"><Link href="/" className="btn"><T ru="Рассчитать банкет" kk="Банкетті есептеу" /></Link></div>
    </>
  );
}
