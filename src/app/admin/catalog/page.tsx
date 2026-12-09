import type { Metadata } from 'next';
import Link from 'next/link';
import { Logo } from '@/components/Chrome';
import { AdminLogin, LogoutButton } from '@/components/admin/AdminBits';
import { CatalogRow } from '@/components/admin/CatalogRow';
import { SetsAdmin } from '@/components/admin/SetsAdmin';
import type { SetSection } from '@/lib/types';
import { db } from '@/server/db';
import { adminConfigured, isAdmin } from '@/server/admin';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Каталог — Royal Rose', robots: { index: false, follow: false } };

const MODES: [string, string][] = [['fixed', 'В расчёт'], ['from', 'От N (индивидуально)'], ['request', 'По запросу']];

export default async function CatalogAdmin() {
  let body: React.ReactNode;
  if (!adminConfigured()) body = <section className="panel"><h1>Админка не настроена</h1></section>;
  else if (!(await isAdmin())) body = <AdminLogin />;
  else {
    const [sets, usage, addons, cats] = await Promise.all([
      db.menuSet.findMany({ orderBy: [{ sort: 'asc' }, { pricePerGuest: 'asc' }] }),
      db.lead.groupBy({ by: ['setId'], _count: { _all: true } }),
      db.addon.findMany({ orderBy: { sort: 'asc' } }),
      db.dishCategory.findMany({ orderBy: { sort: 'asc' }, include: { dishes: { orderBy: { name: 'asc' } } } }),
    ]);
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

        <h2 className="h3">Тарифы</h2>
        <SetsAdmin sets={sets.map((s) => ({
          id: s.id, name: s.name, pricePerGuest: s.pricePerGuest, description: s.description, badge: s.badge, imageUrl: s.imageUrl,
          ctaLabel: s.ctaLabel, sort: s.sort, active: s.active,
          sections: Array.isArray(s.details) ? (s.details as unknown as SetSection[]) : [],
          used: usage.find((u) => u.setId === s.id)?._count._all ?? 0,
        }))} />

        <h2 className="h3">Услуги и допы</h2>
        <div className="adm-table-wrap"><table className="adm-table"><tbody>
          {addons.map((a) => (
            <CatalogRow key={a.id} kind="addon" id={a.id} title={a.name} fields={[
              { key: 'name', label: 'Название', value: a.name, type: 'text' },
              { key: 'price', label: 'Цена', value: a.price, type: 'number', width: 110 },
              { key: 'mode', label: 'Вид', value: a.mode, type: 'select', options: MODES },
              { key: 'note', label: 'Пояснение', value: a.note ?? '', type: 'text', width: 280 },
            ]} />
          ))}
        </tbody></table></div>

        <h2 className="h3">Блюда (цена за стол, ₸)</h2>
        {cats.map((c) => (
          <details key={c.id} style={{ marginBottom: 8 }}>
            <summary><b>{c.name}</b> <span className="muted small">({c.dishes.length})</span></summary>
            <div className="adm-table-wrap"><table className="adm-table"><tbody>
              {c.dishes.map((d) => (
                <CatalogRow key={d.id} kind="dish" id={d.id} title={d.name} fields={[
                  { key: 'name', label: 'Название', value: d.name, type: 'text' },
                  { key: 'pricePerTable', label: 'Цена за стол', value: d.pricePerTable, type: 'number', width: 110 },
                  { key: 'active', label: 'Показывать', value: String(d.active), type: 'select', options: [['true', 'Да'], ['false', 'Нет']] },
                ]} />
              ))}
            </tbody></table></div>
          </details>
        ))}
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
