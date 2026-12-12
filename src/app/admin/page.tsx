import type { Metadata } from 'next';
import Link from 'next/link';
import { Logo } from '@/components/Chrome';
import { AdminLogin, LogoutButton } from '@/components/admin/AdminBits';
import { NewLead } from '@/components/admin/NewLead';
import { DeleteLead } from '@/components/admin/DeleteLead';
import { LEAD_STATUS } from '@/server/leadform';
import { db } from '@/server/db';
import { getCatalog } from '@/server/catalog';
import { matchesQuery } from '@/lib/search';
import { adminConfigured, contractsEnabled, isAdmin } from '@/server/admin';
import { fmt } from '@/lib/pricing';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Менеджер — Royal Rose', robots: { index: false, follow: false } };

const STATUS: Record<string, string> = { draft: 'черновик', sent: 'отправлен', signed: 'подписан', void: 'аннулирован' };

export default async function Admin({ searchParams }: { searchParams: Promise<{ tab?: string; q?: string }> }) {
  const sp = await searchParams;
  const archive = sp.tab === 'archive';
  const q = (sp.q ?? '').trim().slice(0, 80);
  let body: React.ReactNode;
  if (!adminConfigured()) {
    body = (
      <section className="panel">
        <h1>Админка не настроена</h1>
        <p className="muted" style={{ lineHeight: 1.6 }}>Задайте переменную <code>ADMIN_PASSWORD</code> в Vercel (Settings → Environment Variables) и перезапустите деплой.</p>
      </section>
    );
  } else if (!(await isAdmin())) {
    body = <AdminLogin />;
  } else {
    const [cat, leads, contracts] = await Promise.all([
      getCatalog({ all: true }),
      db.lead.findMany({ where: archive ? { status: 'archived' } : { status: { not: 'archived' } }, orderBy: { createdAt: 'desc' }, take: q ? 1000 : 100 }),
      db.contract.findMany({ select: { id: true, leadId: true, status: true } }),
    ]);
    const ev = Object.fromEntries(cat.events.map((e) => [e.id, e.name]));
    const set = Object.fromEntries(cat.sets.map((s) => [s.id, s.name]));
    const shown = q ? leads.filter((l) => matchesQuery({ text: [l.name, ev[l.eventId] ?? '', set[l.setId] ?? '', l.eventNote ?? ''], phones: [l.phone], ids: [], dates: l.date ? [l.date.toISOString().slice(0, 10)] : [] }, q)).slice(0, 200) : leads;
    const byLead = new Map<string, string>();
    contracts.forEach((c) => c.leadId && byLead.set(c.leadId, c.status));
    body = (
      <>
        <div className="row-between" style={{ alignItems: 'center' }}>
          <h1 className="h2" style={{ fontSize: 30 }}>Заявки</h1>
          <div className="btn-row" style={{ gap: 8 }}><NewLead /><LogoutButton /></div>
        </div>
        <div className="chips" role="tablist">
          <Link className="chip" role="tab" aria-selected={!archive} aria-pressed={!archive} href="/admin">Активные</Link>
          <Link className="chip" role="tab" aria-selected={archive} aria-pressed={archive} href="/admin?tab=archive">Архив</Link>
          <Link className="chip" href="/admin/inbox">Входящие</Link>
          <Link className="chip" href="/admin/calls">Звонки</Link>
          <Link className="chip" href="/admin/analytics">Аналитика</Link>
          <Link className="chip" href="/admin/catalog">Каталог</Link>
          <Link className="chip" href="/admin/contracts">Договоры</Link>
          <Link className="chip" href="/admin/site">Сайт</Link>
          <Link className="chip" href="/admin/log">Журнал</Link>
        </div>
        <form method="get" className="btn-row" style={{ gap: 8 }}>
          {archive && <input type="hidden" name="tab" value="archive" />}
          <input className="input" name="q" defaultValue={q} placeholder="Имя, фамилия, телефон, дата (20.06.2027), вид мероприятия, меню" aria-label="Поиск заявки" />
          <button className="btn btn-sm">Найти</button>
          {q && <Link className="btn btn-chip btn-sm" href={archive ? '/admin?tab=archive' : '/admin'}>Сбросить</Link>}
        </form>
        {!contractsEnabled() && <p className="adm-warn">Договоры выключены (CONTRACTS_ENABLED не задан): включайте после проверки шаблона юристом.</p>}
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Когда</th><th>Клиент</th><th>Телефон</th><th>Мероприятие</th><th>Гостей</th><th>Меню</th><th>Итого</th><th>Статус</th><th>Договор</th>{archive && <th></th>}</tr></thead>
            <tbody>
              {shown.map((l) => (
                <tr key={l.id}>
                  <td>{l.createdAt.toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' })}</td>
                  <td><Link href={`/admin/leads/${l.id}`}>{l.name}</Link></td>
                  <td>{l.phone}</td>
                  <td>{ev[l.eventId] ?? l.eventId}</td>
                  <td>{l.guests}</td>
                  <td>{set[l.setId] ?? l.setId}</td>
                  <td>{fmt(l.total)}</td>
                  <td>{LEAD_STATUS[l.status] ?? l.status}</td>
                  <td>{byLead.has(l.id) ? STATUS[byLead.get(l.id)!] : '—'}</td>
                  {archive && <td><DeleteLead leadId={l.id} redirect={false} /></td>}
                </tr>
              ))}
              {shown.length === 0 && <tr><td colSpan={10} className="muted">{q ? 'Ничего не найдено. Попробуйте часть имени или номера.' : archive ? 'В архиве пусто.' : 'Заявок пока нет.'}</td></tr>}
            </tbody>
          </table>
        </div>
      </>
    );
  }
  return (
    <main className="wrap" style={{ padding: '32px 20px 60px', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Logo />
      {body}
    </main>
  );
}
