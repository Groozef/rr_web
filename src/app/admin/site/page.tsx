import type { Metadata } from 'next';
import Link from 'next/link';
import { Logo } from '@/components/Chrome';
import { AdminLogin, LogoutButton } from '@/components/admin/AdminBits';
import { SiteForm } from '@/components/admin/SiteForm';
import { getSite } from '@/server/site';
import { adminConfigured, isAdmin } from '@/server/admin';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Сайт — Royal Rose', robots: { index: false, follow: false } };

export default async function SiteAdmin() {
  let body: React.ReactNode;
  if (!adminConfigured()) body = <section className="panel"><h1>Админка не настроена</h1></section>;
  else if (!(await isAdmin())) body = <AdminLogin />;
  else {
    const site = await getSite();
    body = (
      <>
        <div className="row-between" style={{ alignItems: 'center' }}>
          <h1 className="h2" style={{ fontSize: 30 }}>Сайт</h1>
          <div className="btn-row" style={{ gap: 8 }}><LogoutButton /></div>
        </div>
        <div className="chips">
          <Link className="chip" href="/admin">Заявки</Link>
          <Link className="chip" href="/admin/inbox">Входящие</Link>
          <Link className="chip" href="/admin/calls">Звонки</Link>
          <Link className="chip" href="/admin/analytics">Аналитика</Link>
          <Link className="chip" href="/admin/catalog">Каталог</Link>
          <Link className="chip" href="/admin/contracts">Договоры</Link>
          <Link className="chip" aria-pressed href="/admin/site">Сайт</Link>
          <Link className="chip" href="/admin/log">Журнал</Link>
        </div>
        <p className="muted small">Телефоны, ссылки, адрес и логотип. Изменения видны на сайте сразу.</p>
        <SiteForm initial={site} />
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
