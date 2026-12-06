import { NextResponse } from 'next/server';
import { db } from '@/server/db';
import { bearerOk } from '@/server/secrets';
import { fmtDue, parseDue } from '@/lib/tasks';

export const dynamic = 'force-dynamic';

// Обмен с Google Таблицей «Операционка» (Apps Script на стороне таблицы). Доступ: Authorization: Bearer <SHEETS_TOKEN>.
// GET  → список задач; POST {rows:[{id?, title, assignee, due, status, note}]} → создать/обновить.
export async function GET(req: Request) {
  if (!bearerOk(req, 'SHEETS_TOKEN')) return NextResponse.json({ error: 'Нет доступа' }, { status: 401 });
  const tasks = await db.task.findMany({ include: { assignee: true }, orderBy: [{ status: 'asc' }, { dueAt: 'asc' }], take: 1000 });
  return NextResponse.json({
    rows: tasks.map((t) => ({ id: t.id, title: t.title, assignee: t.assignee?.name ?? '', due: t.dueAt ? fmtDue(t.dueAt) : '', status: t.status, note: t.note ?? '', leadId: t.leadId ?? '' })),
  });
}

export async function POST(req: Request) {
  if (!bearerOk(req, 'SHEETS_TOKEN')) return NextResponse.json({ error: 'Нет доступа' }, { status: 401 });
  const body = await req.json().catch(() => null);
  const rows: Record<string, unknown>[] = Array.isArray(body?.rows) ? body.rows.slice(0, 500) : [];
  const users = await db.tgUser.findMany();
  const byName = new Map(users.map((u) => [u.name.toLowerCase(), u.id]));
  let created = 0, updated = 0, skipped = 0;
  for (const r of rows) {
    const title = typeof r.title === 'string' ? r.title.replace(/\s+/g, ' ').trim().slice(0, 200) : '';
    if (title.length < 2) { skipped++; continue; }
    const data = {
      title,
      note: typeof r.note === 'string' && r.note.trim() ? r.note.trim().slice(0, 500) : null,
      assigneeId: typeof r.assignee === 'string' ? byName.get(r.assignee.trim().toLowerCase()) ?? null : null,
      dueAt: parseDue(r.due),
      status: r.status === 'done' ? 'done' : 'open',
      doneAt: r.status === 'done' ? new Date() : null,
    };
    const id = typeof r.id === 'string' ? r.id : '';
    if (id && (await db.task.findUnique({ where: { id }, select: { id: true } }))) { await db.task.update({ where: { id }, data }); updated++; }
    else { await db.task.create({ data: { ...data, source: 'sheet' } }); created++; }
  }
  return NextResponse.json({ created, updated, skipped });
}
