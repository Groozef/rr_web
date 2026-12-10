import { NextResponse } from 'next/server';
import { db } from '@/server/db';
import { requireAdmin } from '@/server/admin';
import { logAdmin } from '@/server/adminlog';
import { IMG_URL } from '@/lib/image';

export const dynamic = 'force-dynamic';

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
const txt = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max) : '');

/** Залы: правка названия, вместимости, подписи и фото. Залы не добавляются и не удаляются: от них зависят расчёт и заявки. */
export async function POST(req: Request) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const b = (await req.json().catch(() => null)) as { id?: string; data?: Record<string, unknown> } | null;
  const id = typeof b?.id === 'string' ? b.id.slice(0, 60) : '';
  const row = id ? await db.hall.findUnique({ where: { id } }) : null;
  if (!b || !row) return bad('Зал не найден', 404);
  const d = b.data ?? {};
  const name = txt(d.name, 80);
  if (!name) return bad('Нужно название');
  const capRaw = txt(d.capacity, 6);
  const capacity = capRaw === '' ? null : Number(capRaw);
  if (capacity !== null && (!Number.isInteger(capacity) || capacity < 1 || capacity > 5000)) return bad('Вместимость: целое число от 1 или пусто');
  const img = txt(d.imageUrl, 200);
  if (img !== '' && !IMG_URL.test(img)) return bad('Фото: загрузите файл через кнопку');
  const sort = Number.isInteger(Number(d.sort)) ? Number(d.sort) : row.sort;
  await db.hall.update({ where: { id }, data: { name, capacity, note: txt(d.note, 120) || null, imageUrl: img || null, sort } });
  await logAdmin('Зал изменён', id, name);
  return NextResponse.json({ ok: true });
}
