import { NextResponse } from 'next/server';
import { randomBytes } from 'node:crypto';
import type { Prisma } from '@prisma/client';
import { db } from '@/server/db';
import { requireAdmin } from '@/server/admin';
import { logAdmin } from '@/server/adminlog';
import { parseSetInput } from '@/lib/set-edit';
import type { SetSection } from '@/lib/types';

export const dynamic = 'force-dynamic';

// Тарифы: добавить, изменить, убрать в архив / вернуть, удалить. Цены в заявках и договорах уже зафиксированы и не меняются.
export async function POST(req: Request) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const body = (await req.json().catch(() => null)) as { action?: string; id?: string; data?: unknown } | null;
  if (!body || typeof body.action !== 'string') return NextResponse.json({ error: 'Пустой запрос' }, { status: 400 });
  const id = typeof body.id === 'string' ? body.id.slice(0, 60) : '';

  if (body.action === 'create') {
    const p = parseSetInput(body.data);
    if ('error' in p) return NextResponse.json({ error: p.error }, { status: 400 });
    const newId = 'set-' + randomBytes(4).toString('hex');
    const { details, ...rest } = p.data;
    await db.menuSet.create({ data: { id: newId, ...rest, details: details as unknown as Prisma.InputJsonValue, active: true } });
    await logAdmin('Тариф добавлен', newId, p.data.name);
    return NextResponse.json({ ok: true, id: newId });
  }

  const set = id ? await db.menuSet.findUnique({ where: { id } }) : null;
  if (!set) return NextResponse.json({ error: 'Тариф не найден' }, { status: 404 });

  if (body.action === 'update') {
    const current = Array.isArray(set.details) ? (set.details as unknown as SetSection[]) : [];
    const p = parseSetInput(body.data, current);
    if ('error' in p) return NextResponse.json({ error: p.error }, { status: 400 });
    const { details, ...rest } = p.data;
    await db.menuSet.update({ where: { id }, data: { ...rest, details: details as unknown as Prisma.InputJsonValue } });
    await logAdmin('Тариф изменён', id, p.data.name);
    return NextResponse.json({ ok: true });
  }
  if (body.action === 'archive' || body.action === 'restore') {
    await db.menuSet.update({ where: { id }, data: { active: body.action === 'restore' } });
    await logAdmin(body.action === 'archive' ? 'Тариф в архив' : 'Тариф возвращён', id, set.name);
    return NextResponse.json({ ok: true });
  }
  if (body.action === 'delete') {
    // Удалять можно только то, чем не пользовались: иначе в старых заявках пропадёт название тарифа
    const used = await db.lead.count({ where: { setId: id } });
    if (used > 0) return NextResponse.json({ error: `Тариф есть в заявках (${used}). Уберите его в архив: с сайта он исчезнет, а в заявках сохранится.` }, { status: 409 });
    await db.menuSet.delete({ where: { id } });
    await logAdmin('Тариф удалён', id, set.name);
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: 'Неизвестное действие' }, { status: 400 });
}
