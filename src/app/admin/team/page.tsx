import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Logo } from '@/components/Chrome';
import { AddMember, ToggleMember } from '@/components/admin/TeamTools';
import { db } from '@/server/db';
import { isAdmin } from '@/server/admin';
import { tgEnabled } from '@/server/telegram';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Команда — Royal Rose', robots: { index: false, follow: false } };

export default async function Team() {
  if (!(await isAdmin())) notFound();
  const users = await db.tgUser.findMany({ orderBy: { createdAt: 'asc' } });
  return (
    <main className="wrap" style={{ maxWidth: 900, padding: '32px 20px 60px', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Logo />
      <Link href="/admin">← Заявки</Link>
      <h1 className="h2" style={{ fontSize: 30 }}>Команда</h1>
      {!tgEnabled() && <p className="adm-warn">Бот не подключён: задайте TELEGRAM_BOT_TOKEN. Список сотрудников можно вести уже сейчас.</p>}
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead><tr><th>Имя</th><th>Роль</th><th>Telegram ID</th><th>Статус</th><th></th></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}><td>{u.name}</td><td>{u.role === 'owner' ? 'Руководитель' : 'Менеджер'}</td><td>{u.telegramId}</td><td>{u.active ? 'активен' : 'отключён'}</td><td><ToggleMember id={u.id} active={u.active} /></td></tr>
            ))}
            {users.length === 0 && <tr><td colSpan={5} className="muted">Пока никого. Руководитель появится после первого входа через Telegram (его ID задаётся переменной TELEGRAM_OWNER_IDS).</td></tr>}
          </tbody>
        </table>
      </div>
      <AddMember />
    </main>
  );
}
