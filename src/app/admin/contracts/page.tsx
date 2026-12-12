import type { Metadata } from 'next';
import Link from 'next/link';
import { Logo } from '@/components/Chrome';
import { AdminLogin, LogoutButton } from '@/components/admin/AdminBits';
import { db } from '@/server/db';
import { adminConfigured, isAdmin } from '@/server/admin';
import { matchesQuery } from '@/lib/search';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Договоры — Royal Rose', robots: { index: false, follow: false } };

const STATUS: Record<string, string> = { draft: 'черновик', sent: 'у клиента', signed: 'подписан', void: 'аннулирован' };
const money = (n: number) => `${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} ₸`;
type Terms = { customerName?: string; customerPhone?: string; customerIin?: string; eventDate?: string; eventName?: string; hallName?: string; total?: number; guests?: number };

export default async function ContractsAdmin({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = '' } = await searchParams;
  let body: React.ReactNode;
  if (!adminConfigured()) body = <section className="panel"><h1>Админка не настроена</h1></section>;
  else if (!(await isAdmin())) body = <AdminLogin />;
  else {
    const rows = await db.contract.findMany({ orderBy: { createdAt: 'desc' }, take: 300, select: { id: true, status: true, createdAt: true, signedAt: true, terms: true } });
    const list = rows
      .map((c) => ({ ...c, t: (c.terms ?? {}) as Terms }))
      .filter((c) => matchesQuery({ text: [c.t.customerName ?? '', c.t.hallName ?? '', c.t.eventName ?? ''], phones: [c.t.customerPhone ?? ''], ids: [c.t.customerIin ?? ''], dates: [c.t.eventDate ?? ''] }, q));
    body = (
      <>
        <div className="row-between" style={{ alignItems: 'center' }}>
          <h1 className="h2" style={{ fontSize: 30 }}>Договоры</h1>
          <div className="btn-row" style={{ gap: 8 }}><LogoutButton /></div>
        </div>
        <div className="chips">
          <Link className="chip" href="/admin">Заявки</Link>
          <Link className="chip" href="/admin/inbox">Входящие</Link>
          <Link className="chip" href="/admin/calls">Звонки</Link>
          <Link className="chip" href="/admin/analytics">Аналитика</Link>
          <Link className="chip" href="/admin/catalog">Каталог</Link>
          <Link className="chip" aria-pressed href="/admin/contracts">Договоры</Link>
          <Link className="chip" href="/admin/site">Сайт</Link>
          <Link className="chip" href="/admin/log">Журнал</Link>
        </div>
        <form method="get" className="btn-row" style={{ gap: 8 }}>
          <input className="input" name="q" defaultValue={q} placeholder="Имя, фамилия, телефон, ИИН, дата (20.06.2027), зал, вид мероприятия" aria-label="Поиск договора" />
          <button className="btn btn-chip">Найти</button>
        </form>
        <p className="muted small">Откройте договор и нажмите «Печать / PDF»: получится файл с подписью и контрольной суммой.</p>
        <div className="adm-table-wrap"><table className="adm-table"><tbody>
          {list.length === 0 && <tr><td className="muted">Ничего не найдено.</td></tr>}
          {list.map((c) => (
            <tr key={c.id}>
              <td><Link href={`/admin/contracts/${c.id}`}><b>{c.t.customerName ?? 'Без имени'}</b></Link></td>
              <td>{c.t.eventDate ? c.t.eventDate.split('-').reverse().join('.') : ''}</td>
              <td>{c.t.hallName ?? ''}</td>
              <td>{typeof c.t.total === 'number' ? money(c.t.total) : ''}</td>
              <td><span className={`adm-status s-${c.status}`}>{STATUS[c.status] ?? c.status}</span></td>
            </tr>
          ))}
        </tbody></table></div>
      </>
    );
  }
  return <main className="wrap" style={{ padding: '24px 20px 60px' }}><Logo />{body}</main>;
}
