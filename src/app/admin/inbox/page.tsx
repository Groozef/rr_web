import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Logo } from '@/components/Chrome';
import { CategorySelect, InboxButtons } from '@/components/admin/InboxTools';
import { db } from '@/server/db';
import { isAdmin } from '@/server/admin';
import { isLead, type Category } from '@/lib/classify';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Входящие — Royal Rose', robots: { index: false, follow: false } };

export default async function Inbox({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  if (!(await isAdmin())) notFound();
  const archive = (await searchParams).tab === 'archive';
  const msgs = await db.inboxMessage.findMany({
    where: archive ? { status: 'archived' } : { status: 'new' },
    orderBy: { createdAt: 'desc' }, take: 100,
  });
  return (
    <main className="wrap" style={{ maxWidth: 1000, padding: '32px 20px 60px', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Logo />
      <Link href="/admin">← Заявки</Link>
      <h1 className="h2" style={{ fontSize: 30 }}>Входящие</h1>
      <p className="muted small">Сообщения из WhatsApp и Instagram: робот сам определил, что это. Настоящие заявки приходят в Telegram, остальное ждёт здесь. Если ошибся, поменяйте категорию.</p>
      <div className="chips">
        <Link className="chip" aria-pressed={!archive} href="/admin/inbox">Новые</Link>
        <Link className="chip" aria-pressed={archive} href="/admin/inbox?tab=archive">Архив</Link>
      </div>
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead><tr><th>Когда</th><th>От кого</th><th>Сообщение</th><th>Категория</th><th></th></tr></thead>
          <tbody>
            {msgs.map((m) => (
              <tr key={m.id}>
                <td>{m.createdAt.toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' })}</td>
                <td>{m.name ? <b>{m.name}<br /></b> : null}{m.contact}<div className="muted small">{m.channel}{m.venue ? ` · ${m.venue === 'resto' ? 'рестобар' : 'банкетный зал'}` : ''}</div></td>
                <td style={{ maxWidth: 360, overflowWrap: 'anywhere' }}>{m.text}</td>
                <td><CategorySelect id={m.id} value={m.category} /><div className="muted small">{isLead(m.category as Category) ? 'уверенность' : ''} {m.confidence}%</div></td>
                <td><InboxButtons id={m.id} archived={archive} /></td>
              </tr>
            ))}
            {msgs.length === 0 && <tr><td colSpan={5} className="muted">{archive ? 'Архив пуст.' : 'Новых сообщений нет.'}</td></tr>}
          </tbody>
        </table>
      </div>
    </main>
  );
}
