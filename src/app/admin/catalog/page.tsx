import type { Metadata } from 'next';
import Link from 'next/link';
import { Logo } from '@/components/Chrome';
import { AdminLogin, LogoutButton } from '@/components/admin/AdminBits';
import { SetsAdmin } from '@/components/admin/SetsAdmin';
import { AddonsAdmin, DishesAdmin } from '@/components/admin/ItemsAdmin';
import { HallsAdmin } from '@/components/admin/HallsAdmin';
import { RestoAdmin } from '@/components/admin/RestoAdmin';
import type { SetSection } from '@/lib/types';
import { db } from '@/server/db';
import { adminConfigured, isAdmin } from '@/server/admin';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Каталог — Royal Rose', robots: { index: false, follow: false } };

const SECTIONS = [
  { id: 'sets', title: 'Тарифы', hint: 'Classic, Exclusive, VIP, Luxury: цена за гостя, фото, состав' },
  { id: 'dishes', title: 'Меню банкет-зала', hint: 'Блюда по категориям: цена за стол, фото' },
  { id: 'addons', title: 'Доп. услуги банкет-зала', hint: 'Свет и звук, барашек, фотозона, декор…' },
  { id: 'halls', title: 'Залы', hint: 'Фото, название, вместимость: блок «Залы» на сайте' },
  { id: 'resto', title: 'Меню лаундж-бара', hint: 'Кухня и бар: позиции и цены' },
] as const;

export default async function CatalogAdmin({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const { s: want } = await searchParams;
  const sec = SECTIONS.find((x) => x.id === want);
  let body: React.ReactNode;
  if (!adminConfigured()) body = <section className="panel"><h1>Админка не настроена</h1></section>;
  else if (!(await isAdmin())) body = <AdminLogin />;
  else {
    const [sets, usage, addons, cats, leadItems, restoGroups, halls] = await Promise.all([
      db.menuSet.findMany({ orderBy: [{ sort: 'asc' }, { pricePerGuest: 'asc' }] }),
      db.lead.groupBy({ by: ['setId'], _count: { _all: true } }),
      db.addon.findMany({ orderBy: { sort: 'asc' } }),
      db.dishCategory.findMany({ orderBy: { sort: 'asc' }, include: { dishes: { orderBy: { name: 'asc' } } } }),
      db.lead.findMany({ select: { addonIds: true, dishIds: true } }),
      db.menuGroup.findMany({ orderBy: [{ section: 'desc' }, { sort: 'asc' }], include: { items: { orderBy: { sort: 'asc' } } } }),
      db.hall.findMany({ orderBy: { sort: 'asc' } }),
    ]);
    const count: Record<string, number> = { sets: sets.length, dishes: cats.reduce((n, c) => n + c.dishes.length, 0), addons: addons.length, halls: halls.length, resto: restoGroups.reduce((n, g) => n + g.items.length, 0) };
    const usedBy = (field: 'addonIds' | 'dishIds', id: string) => leadItems.filter((l) => l[field].includes(id)).length;
    body = (
      <>
        <div className="row-between" style={{ alignItems: 'center' }}>
          <h1 className="h2" style={{ fontSize: 30 }}>Каталог</h1>
          <div className="btn-row" style={{ gap: 8 }}><LogoutButton /></div>
        </div>
        <div className="chips">
          <Link className="chip" href="/admin">Заявки</Link>
          <Link className="chip" href="/admin/inbox">Входящие</Link>
          <Link className="chip" href="/admin/calls">Звонки</Link>
          <Link className="chip" href="/admin/analytics">Аналитика</Link>
          <Link className="chip" aria-pressed href="/admin/catalog">Каталог</Link>
          <Link className="chip" href="/admin/contracts">Договоры</Link>
          <Link className="chip" href="/admin/site">Сайт</Link>
          <Link className="chip" href="/admin/log">Журнал</Link>
        </div>
        <p className="muted small">Изменения видны на сайте сразу. Цены в уже созданных заявках и договорах не меняются.</p>

        {!sec ? (
          <div className="hub-grid">
            {SECTIONS.map((x) => (
              <Link key={x.id} href={`/admin/catalog?s=${x.id}`} className="hub-card">
                <b>{x.title}</b>
                <span className="muted small">{x.hint}</span>
                <span className="hub-count">{count[x.id]} поз.</span>
              </Link>
            ))}
          </div>
        ) : (
          <>
            <div className="chips">
              <Link className="chip" href="/admin/catalog">← Каталог</Link>
              {SECTIONS.map((x) => <Link key={x.id} className="chip" aria-pressed={x.id === sec.id} href={`/admin/catalog?s=${x.id}`}>{x.title}</Link>)}
            </div>
            <h2 className="h3">{sec.title}</h2>
            {sec.id === 'sets' && (
              <>
        <SetsAdmin sets={sets.map((s) => ({
          id: s.id, name: s.name, pricePerGuest: s.pricePerGuest, description: s.description, badge: s.badge, imageUrl: s.imageUrl,
          ctaLabel: s.ctaLabel, sort: s.sort, active: s.active,
          sections: Array.isArray(s.details) ? (s.details as unknown as SetSection[]) : [],
          used: usage.find((u) => u.setId === s.id)?._count._all ?? 0,
        }))} />

              </>
            )}
            {sec.id === 'addons' && (
              <>
        <AddonsAdmin addons={addons.map((a) => ({ id: a.id, name: a.name, price: a.price, mode: a.mode, note: a.note, imageUrl: a.imageUrl, sort: a.sort, active: a.active, used: usedBy('addonIds', a.id) }))} />

              </>
            )}
            {sec.id === 'dishes' && (
              <>
        <DishesAdmin cats={cats.map((c) => ({
          id: c.id, name: c.name, sort: c.sort,
          dishes: c.dishes.map((d) => ({ id: d.id, categoryId: d.categoryId, name: d.name, note: d.note, pricePerTable: d.pricePerTable, popular: d.popular, imageUrl: d.imageUrl, active: d.active, used: usedBy('dishIds', d.id) })),
        }))} />
              </>
            )}
            {sec.id === 'halls' && <HallsAdmin halls={halls.map((h) => ({ id: h.id, name: h.name, capacity: h.capacity, note: h.note, imageUrl: h.imageUrl, sort: h.sort }))} />}
            {sec.id === 'resto' && (
              <RestoAdmin groups={restoGroups.map((g) => ({ id: g.id, section: g.section === 'bar' ? 'bar' : 'kitchen', name: g.name, items: g.items.map((i) => ({ id: i.id, groupId: i.groupId, name: i.name, price: i.price, unit: i.unit })) }))} />
            )}
          </>
        )}
      </>
    );
  }
  return (
    <main className="wrap" style={{ paddingTop: 24, paddingBottom: 64 }}>
      <Logo />
      {body}
    </main>
  );
}
