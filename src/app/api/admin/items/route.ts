import { NextResponse } from 'next/server';
import { randomBytes } from 'node:crypto';
import { db } from '@/server/db';
import { requireAdmin } from '@/server/admin';
import { logAdmin } from '@/server/adminlog';
import { parseAddonInput, parseCategoryInput, parseDishInput } from '@/lib/item-edit';

export const dynamic = 'force-dynamic';

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
const newId = (p: string) => `${p}-${randomBytes(4).toString('hex')}`;

// Допы, блюда и категории: добавить, изменить, архив / возврат, удалить. Уже созданные заявки и договоры не меняются.
export async function POST(req: Request) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const b = (await req.json().catch(() => null)) as { kind?: string; action?: string; id?: string; data?: unknown } | null;
  if (!b || typeof b.kind !== 'string' || typeof b.action !== 'string') return bad('Пустой запрос');
  const id = typeof b.id === 'string' ? b.id.slice(0, 60) : '';
  const { kind, action } = b;

  if (kind === 'addon') {
    if (action === 'create') {
      const p = parseAddonInput(b.data);
      if ('error' in p) return bad(p.error);
      const nid = newId('addon');
      await db.addon.create({ data: { id: nid, ...p.data, active: true } });
      await logAdmin('Доп добавлен', nid, p.data.name);
      return NextResponse.json({ ok: true, id: nid });
    }
    const row = id ? await db.addon.findUnique({ where: { id } }) : null;
    if (!row) return bad('Не найдено', 404);
    if (action === 'update') {
      const p = parseAddonInput(b.data);
      if ('error' in p) return bad(p.error);
      await db.addon.update({ where: { id }, data: p.data });
      await logAdmin('Доп изменён', id, p.data.name);
      return NextResponse.json({ ok: true });
    }
    if (action === 'archive' || action === 'restore') {
      await db.addon.update({ where: { id }, data: { active: action === 'restore' } });
      await logAdmin(action === 'archive' ? 'Доп в архив' : 'Доп возвращён', id, row.name);
      return NextResponse.json({ ok: true });
    }
    if (action === 'delete') {
      const used = await db.lead.count({ where: { addonIds: { has: id } } });
      if (used > 0) return bad(`Услуга есть в заявках (${used}). Уберите её в архив: с сайта исчезнет, а в заявках сохранится.`, 409);
      await db.eventPick.deleteMany({ where: { itemType: 'addon', itemId: id } });
      await db.addon.delete({ where: { id } });
      await logAdmin('Доп удалён', id, row.name);
      return NextResponse.json({ ok: true });
    }
  }

  if (kind === 'dish') {
    if (action === 'create') {
      const p = parseDishInput(b.data);
      if ('error' in p) return bad(p.error);
      if (!(await db.dishCategory.findUnique({ where: { id: p.data.categoryId } }))) return bad('Категория не найдена');
      const nid = newId('dish');
      await db.dish.create({ data: { id: nid, ...p.data } });
      await logAdmin('Блюдо добавлено', nid, p.data.name);
      return NextResponse.json({ ok: true, id: nid });
    }
    const row = id ? await db.dish.findUnique({ where: { id } }) : null;
    if (!row) return bad('Не найдено', 404);
    if (action === 'update') {
      const p = parseDishInput(b.data);
      if ('error' in p) return bad(p.error);
      if (!(await db.dishCategory.findUnique({ where: { id: p.data.categoryId } }))) return bad('Категория не найдена');
      await db.dish.update({ where: { id }, data: p.data });
      await logAdmin('Блюдо изменено', id, p.data.name);
      return NextResponse.json({ ok: true });
    }
    if (action === 'archive' || action === 'restore') {
      await db.dish.update({ where: { id }, data: { active: action === 'restore' } });
      await logAdmin(action === 'archive' ? 'Блюдо в архив' : 'Блюдо возвращено', id, row.name);
      return NextResponse.json({ ok: true });
    }
    if (action === 'delete') {
      const used = await db.lead.count({ where: { dishIds: { has: id } } });
      if (used > 0) return bad(`Блюдо есть в заявках (${used}). Уберите его в архив.`, 409);
      await db.eventPick.deleteMany({ where: { itemType: 'dish', itemId: id } });
      await db.dish.delete({ where: { id } });
      await logAdmin('Блюдо удалено', id, row.name);
      return NextResponse.json({ ok: true });
    }
  }

  if (kind === 'category') {
    if (action === 'create') {
      const p = parseCategoryInput(b.data);
      if ('error' in p) return bad(p.error);
      const nid = newId('cat');
      await db.dishCategory.create({ data: { id: nid, ...p.data } });
      await logAdmin('Категория добавлена', nid, p.data.name);
      return NextResponse.json({ ok: true, id: nid });
    }
    const row = id ? await db.dishCategory.findUnique({ where: { id }, include: { _count: { select: { dishes: true } } } }) : null;
    if (!row) return bad('Не найдено', 404);
    if (action === 'update') {
      const p = parseCategoryInput(b.data);
      if ('error' in p) return bad(p.error);
      await db.dishCategory.update({ where: { id }, data: p.data });
      await logAdmin('Категория изменена', id, p.data.name);
      return NextResponse.json({ ok: true });
    }
    if (action === 'delete') {
      if (row._count.dishes > 0) return bad(`В категории есть блюда (${row._count.dishes}). Сначала перенесите или удалите их.`, 409);
      await db.dishCategory.delete({ where: { id } });
      await logAdmin('Категория удалена', id, row.name);
      return NextResponse.json({ ok: true });
    }
  }

  return bad('Неизвестное действие');
}
