import type { Metadata } from 'next';
import Link from 'next/link';
import { Logo } from '@/components/Chrome';
import { AdminLogin, LogoutButton } from '@/components/admin/AdminBits';
import { SetsAdmin } from '@/components/admin/SetsAdmin';
import { AddonsAdmin, DishesAdmin } from '@/components/admin/ItemsAdmin';
import type { SetSection } from '@/lib/types';
import { db } from '@/server/db';
import { adminConfigured, isAdmin } from '@/server/admin';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Каталог — Royal Rose', robots: { index: false, follow: false } };

export default async function CatalogAdmin() {
  let body: React.ReactNode;
  if (!adminConfigured()) body = <section className="panel"><h1>Админка не настроена</h1></section>;
  else if (!(await isAdmin())) body = <AdminLogin />;
  else {
    const [sets, usage, addons, cats, leadItems] = await Promise.all([
      db.menuSet.findMany({ orderBy: [{ sort: 'asc' }, { pricePerGuest: 'asc' }] }),
      db.lead.groupBy({ by: ['setId'], _count: { _all: true } }),
      db.addon.findMany({ orderBy: { sort: 'asc' } }),
      db.dishCategory.findMany({ orderBy: { sort: 'asc' }, include: { dishes: { orderBy: { name: 'asc' } } } }),
      db.lead.findMany({ select: { addonIds: true, dishIds: true } }),
    ]);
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
          <Link className="chip" aria-pressed href="/admin/catalog">Каталог</Link>
          <Link className="chip" href="/admin/contracts">Договоры</Link>
          <Link className="chip" href="/admin/site">Сайт</Link>
          <Link className="chip" href="/admin/log">Журнал</Link>
        </div>
        <p className="muted small">Изменения видны на сайте сразу. Цены в уже созданных заявках и договорах не меняются.</p>

        <h2 className="h3" id="sets">Тарифы</h2>
        <SetsAdmin sets={sets.map((s) => ({
          id: s.id, name: s.name, pricePerGuest: s.pricePerGuest, description: s.description, badge: s.badge, imageUrl: s.imageUrl,
          ctaLabel: s.ctaLabel, sort: s.sort, active: s.active,
          sections: Array.isArray(s.details) ? (s.details as unknown as SetSection[]) : [],
          used: usage.find((u) => u.setId === s.id)?._count._all ?? 0,
        }))} />

        <h2 className="h3" id="addons">Услуги и допы</h2>
        <AddonsAdmin addons={addons.map((a) => ({ id: a.id, name: a.name, price: a.price, mode: a.mode, note: a.note, imageUrl: a.imageUrl, sort: a.sort, active: a.active, used: usedBy('addonIds', a.id) }))} />

        <h2 className="h3" id="dishes">Блюда и категории</h2>
        <DishesAdmin cats={cats.map((c) => ({
          id: c.id, name: c.name, sort: c.sort,
          dishes: c.dishes.map((d) => ({ id: d.id, categoryId: d.categoryId, name: d.name, note: d.note, pricePerTable: d.pricePerTable, popular: d.popular, imageUrl: d.imageUrl, active: d.active, used: usedBy('dishIds', d.id) })),
        }))} />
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
