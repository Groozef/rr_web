import { db } from './db';
import { digestText, type Slot } from '@/lib/tasks';
import { esc, tgEnabled, tgSend, openApp } from './telegram';

/** Напоминания по задачам: утром, в обед, вечером. Каждому сотруднику его задачи, неназначенные уходят руководителям. */
export async function runDigest(slot: Slot, now = new Date()) {
  if (!tgEnabled()) return { sent: 0, skipped: 'telegram-off' as const };
  const users = await db.tgUser.findMany({ where: { active: true } });
  const open = await db.task.findMany({ where: { status: 'open' }, orderBy: { dueAt: 'asc' } });
  let sent = 0;
  for (const u of users) {
    const mine = open.filter((t) => t.assigneeId === u.id || (u.role === 'owner' && !t.assigneeId));
    const text = digestText(mine.map((t) => ({ title: t.title, dueAt: t.dueAt })), slot, now, esc);
    if (!text) continue;
    await tgSend(u.telegramId, text, [[openApp('Открыть задачи', '/admin/tasks')]]);
    sent++;
  }
  return { sent };
}
