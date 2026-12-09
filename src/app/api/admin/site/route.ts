import { NextResponse } from 'next/server';
import { db } from '@/server/db';
import { requireAdmin } from '@/server/admin';
import { logAdmin } from '@/server/adminlog';
import { parseSiteEdit } from '@/lib/site';

export const dynamic = 'force-dynamic';

// Телефоны, ссылки, адрес и логотип сайта. Сохраняется пачкой; пустая ссылка возвращает значение по умолчанию.
export async function POST(req: Request) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const edit = parseSiteEdit(await req.json().catch(() => null));
  if ('error' in edit) return NextResponse.json({ error: edit.error }, { status: 400 });
  for (const [key, value] of Object.entries(edit.values)) {
    await db.siteSetting.upsert({ where: { key }, update: { value: value as string }, create: { key, value: value as string } });
  }
  await logAdmin('Настройки сайта', null, Object.keys(edit.values).join(', '));
  return NextResponse.json({ ok: true });
}
