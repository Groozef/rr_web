import type { Metadata } from 'next';
import Link from 'next/link';
import { Logo } from '@/components/Chrome';
import { AdminLogin, LogoutButton } from '@/components/admin/AdminBits';
import { db } from '@/server/db';
import { adminConfigured, isAdmin } from '@/server/admin';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Журнал — Royal Rose', robots: { index: false, follow: false } };

const when = (d: Date) => d.toLocaleString('ru-RU', { timeZone: 'Asia/Almaty', dateStyle: 'short', timeStyle: 'short' });

export default async function LogAdmin() {
  let body: React.ReactNode;
  if (!adminConfigured()) body = <section className="panel"><h1>Админка не настроена</h1></section>;
  else if (!(await isAdmin())) body = <AdminLogin />;
  else {
    const rows = await db.adminLog.findMany({ orderBy: { createdAt: 'desc' }, take: 200 });
    body = (
      <>
        <div className="row-between" style={{ alignItems: 'center' }}>
          <h1 className="h2" style={{ fontSize: 30 }}>Журнал действий</h1>
          <div className="btn-row" style={{ gap: 8 }}><LogoutButton /></div>
        </div>
        <div className="chips">
          <Link className="chip" href="/admin">Заявки</Link>
          <Link className="chip" href="/admin/inbox">Входящие</Link>
          <Link className="chip" href="/admin/calls">Звонки</Link>
          <Link className="chip" href="/admin/analytics">Аналитика</Link>
          <Link className="chip" href="/admin/catalog">Каталог</Link>
          <Link className="chip" href="/admin/contracts">Договоры</Link>
          <Link className="chip" href="/admin/site">Сайт</Link>
          <Link className="chip" aria-pressed href="/admin/log">Журнал</Link>
        </div>
        <p className="muted small">Последние 200 действий. «Кто»: имя сотрудника при входе через Telegram, «Пароль» при входе по общему паролю.</p>
        <div className="adm-table-wrap"><table className="adm-table"><thead><tr><th>Когда</th><th>Кто</th><th>Действие</th><th>Подробности</th><th>Объект</th></tr></thead><tbody>
          {rows.length === 0 && <tr><td className="muted">Пока пусто.</td></tr>}
          {rows.map((r) => (
            <tr key={r.id}><td>{when(r.createdAt)}</td><td>{r.actor ?? '—'}</td><td><b>{r.action}</b></td><td>{r.detail ?? ''}</td><td className="muted">{r.target ?? ''}</td></tr>
          ))}
        </tbody></table></div>
      </>
    );
  }
  return <main className="wrap" style={{ padding: '24px 20px 60px' }}><Logo />{body}</main>;
}
