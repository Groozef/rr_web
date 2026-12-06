// Задачи сотрудников: чистая логика (границы дней по времени Казахстана, текст напоминаний). Без БД и сети: легко тестировать.
export const TZ_OFFSET_H = 5; // Казахстан UTC+5 (единое время с 2024 года)

export type DigestTask = { title: string; dueAt: Date | null };
export type Slot = 'morning' | 'noon' | 'evening';

/** Начало суток по времени Казахстана для момента t (в UTC). */
export function dayStart(t: Date): Date {
  const local = new Date(t.getTime() + TZ_OFFSET_H * 3600_000);
  local.setUTCHours(0, 0, 0, 0);
  return new Date(local.getTime() - TZ_OFFSET_H * 3600_000);
}

const pad = (n: number) => String(n).padStart(2, '0');
/** «05.12 18:00» по времени Казахстана. */
export function fmtDue(d: Date): string {
  const l = new Date(d.getTime() + TZ_OFFSET_H * 3600_000);
  return `${pad(l.getUTCDate())}.${pad(l.getUTCMonth() + 1)} ${pad(l.getUTCHours())}:${pad(l.getUTCMinutes())}`;
}

export type Buckets = { overdue: DigestTask[]; today: DigestTask[]; soon: DigestTask[]; nodue: DigestTask[] };

/** Раскладка открытых задач: просрочено, сегодня, завтра и послезавтра, без срока. */
export function bucket(tasks: DigestTask[], now: Date): Buckets {
  const start = dayStart(now).getTime();
  const day = 86400_000;
  const b: Buckets = { overdue: [], today: [], soon: [], nodue: [] };
  for (const t of tasks) {
    if (!t.dueAt) b.nodue.push(t);
    else if (t.dueAt.getTime() < start) b.overdue.push(t);
    else if (t.dueAt.getTime() < start + day) b.today.push(t);
    else if (t.dueAt.getTime() < start + 3 * day) b.soon.push(t);
  }
  return b;
}

const line = (t: DigestTask) => `• ${t.title}${t.dueAt ? ` — ${fmtDue(t.dueAt)}` : ''}`;
const HEAD: Record<Slot, string> = {
  morning: '☀️ <b>Доброе утро! Задачи на сегодня</b>',
  noon: '🕐 <b>Напоминание: что ещё не закрыто</b>',
  evening: '🌙 <b>Итоги дня: что осталось</b>',
};

/** Текст напоминания или null, если сказать нечего (тогда сообщение не шлём). */
export function digestText(tasks: DigestTask[], slot: Slot, now: Date, esc: (s: string) => string = (s) => s): string | null {
  const b = bucket(tasks, now);
  const parts: string[] = [];
  if (b.overdue.length) parts.push(`🔴 <b>Просрочено (${b.overdue.length})</b>\n${b.overdue.map((t) => line({ ...t, title: esc(t.title) })).join('\n')}`);
  if (b.today.length) parts.push(`📌 <b>Сегодня (${b.today.length})</b>\n${b.today.map((t) => line({ ...t, title: esc(t.title) })).join('\n')}`);
  if (slot === 'morning') {
    if (b.soon.length) parts.push(`🗓 <b>Ближайшие дни (${b.soon.length})</b>\n${b.soon.map((t) => line({ ...t, title: esc(t.title) })).join('\n')}`);
    if (b.nodue.length) parts.push(`⚪️ <b>Без срока (${b.nodue.length})</b>\n${b.nodue.map((t) => line({ ...t, title: esc(t.title) })).join('\n')}`);
  }
  // в обед и вечером напоминаем только про горящее: просрочено и сегодня
  if (!parts.length) return slot === 'morning' ? `${HEAD[slot]}\nЗадач на сегодня нет. 👌` : null;
  return `${HEAD[slot]}\n\n${parts.join('\n\n')}`;
}

/** Срок из строки таблицы («2026-12-07 18:00» или «07.12.2026 18:00», время Казахстана) → Date (UTC) или null. */
export function parseDue(s: unknown): Date | null {
  if (typeof s !== 'string' || !s.trim()) return null;
  const t = s.trim();
  let m = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2}))?/.exec(t);
  let y: number, mo: number, d: number, h: number, mi: number;
  if (m) { y = +m[1]; mo = +m[2]; d = +m[3]; h = +(m[4] ?? 9); mi = +(m[5] ?? 0); }
  else {
    m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})(?:[ T](\d{1,2}):(\d{2}))?/.exec(t);
    if (!m) return null;
    d = +m[1]; mo = +m[2]; y = +m[3]; h = +(m[4] ?? 9); mi = +(m[5] ?? 0);
  }
  if (mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23 || mi > 59) return null;
  return new Date(Date.UTC(y, mo - 1, d, h - TZ_OFFSET_H, mi));
}
