import type { Metadata } from 'next';
import Link from 'next/link';
import { getCatalog } from '@/server/catalog';
import { Header, FloatingContact, Footer } from '@/components/Chrome';
import { T } from '@/components/Providers';
import { getSite } from '@/server/site';
import { waLinkFor } from '@/lib/site';
import { kyzReviews } from '@/lib/reviews';
import { fmt } from '@/lib/pricing';
import { CONFIG } from '@/lib/config';

export const metadata: Metadata = {
  title: 'Қыз ұзату в Royal Rose — зал, сет, декор и фотозона',
  description: 'Проводите дочь красиво: зал, сет на стол, декор и фотозона в одном расчёте. Сумма — за минуту.',
};

export default async function KyzUzatu() {
  const [cat, site] = await Promise.all([getCatalog(), getSite()]);
  const waLink = (t?: string) => waLinkFor(site.whatsappPhone, t);
  const vip = cat.sets.find((s) => s.id === 'vip');
  const luxury = cat.sets.find((s) => s.id === 'luxury');
  const equip = cat.addons.find((a) => a.id === 'equip');
  const cards = [
    ...[vip, luxury].filter(Boolean).map((s) => ({
      key: s!.id,
      name: <><T ru="Меню" /> {s!.name}</>,
      price: <>{fmt(s!.pricePerGuest)} <T ru="за гостя" /></>,
      note: <T ru={s!.description} />,
    })),
    {
      key: 'equip',
      name: <T ru="Оборудование" />,
      price: equip ? <><T ru="от" /> {fmt(Math.min(...Object.values(equip.hallPrices ?? { x: equip.price })))}</> : null,
      note: <T ru="Свет, звук и кино-съёмка (2 камеры), цена зависит от зала" />,
    },
    { key: 'decor', name: <>Decor Studio</>, price: <T ru="по запросу" />, note: <T ru="Оформление зала живыми цветами, цифровое украшение, выход" /> },
  ];

  return (
    <div className="page-pad">
      <Header cta={false} />

      <section className="wrap" style={{ paddingTop: 20 }}>
        <div className="hero" style={{ minHeight: 'min(440px, 70vh)' }}>
          <div className="hero-ph"><T ru="ФОТО С ҚЫЗ ҰЗАТУ В ЗАЛЕ" /></div>
          <div className="hero-body">
            <span className="pill">Қыз ұзату</span>
            <h1 style={{ fontSize: 'clamp(26px, 7.2vw, 50px)' }}><T ru="Проводите дочь красиво — без лишних хлопот" kk="Қызыңызды әдемі ұзатыңыз — артық уайымсыз" /></h1>
            <p><T ru="Зал, сет на стол, декор и фотозона в одном расчёте. Сумма — за минуту." kk="Зал, үстелге сет, декор және фотозона — бір есепте. Сома — бір минутта." /></p>
            <div className="btn-row">
              <Link href="/calc?event=kyz&set=vip" className="btn"><T ru="Рассчитать қыз ұзату" kk="Қыз ұзатуды есептеу" /></Link>
              <a href={waLink('Здравствуйте! Хочу узнать свободные даты на қыз ұзату.')} className="btn btn-white" target="_blank" rel="noopener"><T ru="Узнать свободные даты" kk="Бос күндерді білу" /></a>
            </div>
          </div>
        </div>
      </section>

      <section className="wrap section">
        <h2 className="h2 sec-head" style={{ fontSize: 'clamp(22px, 5.5vw, 32px)' }}><T ru="Что обычно берут на қыз ұзату" kk="Қыз ұзатуға әдетте не алады" /></h2>
        <div className="grid g-4">
          {cards.map((c) => (
            <div key={c.key} className="card" style={{ overflow: 'hidden' }}>
              <div className="ph ar-43" />
              <div style={{ padding: 16 }}>
                <h3 style={{ fontSize: 17 }}>{c.name}</h3>
                <p style={{ marginTop: 6, fontSize: 15, fontWeight: 700 }}>{c.price}</p>
                <p className="muted" style={{ marginTop: 4, fontSize: 13, lineHeight: 1.5 }}>{c.note}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="wrap section">
        <div className="grid g-3" style={{ gap: 8 }}>
          <div className="stat"><b>★ {site.rating}</b><span>{site.ratingCount} <T ru="оценок в 2ГИС" /></span></div>
          <div className="stat"><b>до {CONFIG.maxGuests}</b><span><T ru="гостей в Большом зале" /></span></div>
          <div className="stat"><b>10+ <T ru="лет" /></b><span><T ru="проводим торжества" /></span></div>
        </div>
        <div className="grid g-3" style={{ marginTop: 12 }}>
          {kyzReviews.map((r) => (
            <figure key={r.id} className="card review" style={{ margin: 0 }}>
              <blockquote style={{ margin: '0 0 12px', lineHeight: 1.6 }}>«{r.text}»</blockquote>
              <small>{r.author} · <T ru="отзыв из 2ГИС" /></small>
            </figure>
          ))}
        </div>
      </section>

      <section className="wrap section" style={{ paddingBottom: 48 }}>
        <div className="cta">
          <div>
            <h2 style={{ fontSize: 'clamp(22px, 5.5vw, 30px)' }}><T ru="Посчитайте свой қыз ұзату" kk="Қыз ұзатуыңызды есептеңіз" /></h2>
            <p><T ru="Конструктор откроется уже настроенным под қыз ұзату." kk="Конструктор қыз ұзатуға бейімделіп ашылады." /></p>
          </div>
          <Link href="/calc?event=kyz&set=vip" className="btn btn-white"><T ru="Рассчитать" kk="Есептеу" /></Link>
        </div>
      </section>

      <Footer />
      <FloatingContact />
    </div>
  );
}
