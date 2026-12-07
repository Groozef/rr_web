import { NextResponse } from 'next/server';
import { db } from '@/server/db';
import { logAdmin } from '@/server/adminlog';
import { requireAdmin } from '@/server/admin';
import { definedOnly, parseCatalogEdit } from '@/lib/catalog-edit';

export const dynamic = 'force-dynamic';

// Менеджер правит цены и названия в каталоге. Данные каталога живут только в БД: правка видна на сайте сразу.
export async function POST(req: Request) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const edit = parseCatalogEdit(await req.json().catch(() => null));
  if ('error' in edit) return NextResponse.json({ error: edit.error }, { status: 400 });
  const data = definedOnly(edit.data);
  if (Object.keys(data).length === 0) return NextResponse.json({ error: 'Нечего сохранять' }, { status: 400 });
  try {
    if (edit.kind === 'set') await db.menuSet.update({ where: { id: edit.id }, data: definedOnly(edit.data) });
    else if (edit.kind === 'addon') await db.addon.update({ where: { id: edit.id }, data: definedOnly(edit.data) });
    else await db.dish.update({ where: { id: edit.id }, data: definedOnly(edit.data) });
  } catch {
    return NextResponse.json({ error: 'Позиция не найдена' }, { status: 404 });
  }
  await logAdmin('Правка каталога', `${edit.kind}:${edit.id}`, Object.keys(data).join(', '));
  return NextResponse.json({ ok: true });
}
