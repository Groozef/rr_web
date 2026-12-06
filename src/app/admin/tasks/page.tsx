import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Logo } from '@/components/Chrome';
import { AddTask, TaskButtons } from '@/components/admin/TaskTools';
import { db } from '@/server/db';
import { isAdmin } from '@/server/admin';
import { bucket, fmtDue } from '@/lib/tasks';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Задачи — Royal Rose', robots: { index: false, follow: false } };

export default async function Tasks() {
  if (!(await isAdmin())) notFound();
  const [users, open, done] = await Promise.all([
    db.tgUser.findMany({ where: { active: true }, orderBy: { name: 'asc' } }),
    db.task.findMany({ where: { status: 'open' }, include: { assignee: true }, orderBy: { dueAt: 'asc' } }),
    db.task.findMany({ where: { status: 'done' }, include: { assignee: true }, orderBy: { doneAt: 'desc' }, take: 10 }),
  ]);
  const b = bucket(open.map((t) => ({ title: t.id, dueAt: t.dueAt })), new Date());
  const byId = new Map(open.map((t) => [t.id, t]));
  const sections: [string, string[]][] = [
    ['Просрочено', b.overdue.map((x) => x.title)], ['Сегодня', b.today.map((x) => x.title)], ['Ближайшие дни', b.soon.map((x) => x.title)], ['Без срока', b.nodue.map((x) => x.title)],
  ];
  const later = open.filter((t) => !sections.some(([, ids]) => ids.includes(t.id)));
  if (later.length) sections.push(['Позже', later.map((t) => t.id)]);

  const Row = ({ t, doneRow }: { t: (typeof open)[number]; doneRow?: boolean }) => (
    <tr key={t.id}>
      <td>{t.title}{t.note ? <div className="muted small">{t.note}</div> : null}</td>
      <td>{t.assignee?.name ?? 'Руководитель'}</td>
      <td>{t.dueAt ? fmtDue(t.dueAt) : '—'}</td>
      <td>{t.leadId ? <Link href={`/admin/leads/${t.leadId}`}>заявка</Link> : ''}</td>
      <td><TaskButtons id={t.id} done={!!doneRow} /></td>
    </tr>
  );

  return (
    <main className="wrap" style={{ maxWidth: 1000, padding: '32px 20px 60px', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Logo />
      <Link href="/admin">← Заявки</Link>
      <h1 className="h2" style={{ fontSize: 30 }}>Задачи</h1>
      <p className="muted small">Утром, в обед и вечером бот напоминает каждому его задачи. Те же задачи видны в Google Таблице «Операционка».</p>
      {sections.filter(([, ids]) => ids.length).map(([title, ids]) => (
        <section key={title}>
          <h2 style={{ fontSize: 18, fontWeight: 800, margin: '8px 0' }}>{title} ({ids.length})</h2>
          <div className="adm-table-wrap"><table className="adm-table"><tbody>{ids.map((id) => <Row key={id} t={byId.get(id)!} />)}</tbody></table></div>
        </section>
      ))}
      {open.length === 0 && <p className="muted">Открытых задач нет.</p>}
      <AddTask users={users.map((u) => ({ id: u.id, name: u.name }))} />
      {done.length > 0 && (
        <section>
          <h2 style={{ fontSize: 18, fontWeight: 800, margin: '8px 0' }}>Недавно закрыто</h2>
          <div className="adm-table-wrap"><table className="adm-table"><tbody>{done.map((t) => <Row key={t.id} t={t} doneRow />)}</tbody></table></div>
        </section>
      )}
    </main>
  );
}
