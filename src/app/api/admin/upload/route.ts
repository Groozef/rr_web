import { NextResponse } from 'next/server';
import { db } from '@/server/db';
import { requireAdmin } from '@/server/admin';
import { logAdmin } from '@/server/adminlog';
import { MAX_IMAGE_BYTES, imgUrl, sniffImage } from '@/lib/image';

export const dynamic = 'force-dynamic';

// Загрузка фото или логотипа менеджером. Тип проверяем по содержимому, размер ограничен: файл хранится в БД.
export async function POST(req: Request) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const len = Number(req.headers.get('content-length') ?? 0);
  if (len > MAX_IMAGE_BYTES + 50_000) return NextResponse.json({ error: 'Файл слишком большой' }, { status: 413 });
  const form = await req.formData().catch(() => null);
  const file = form?.get('file');
  if (!(file instanceof File)) return NextResponse.json({ error: 'Файл не получен' }, { status: 400 });
  if (file.size > MAX_IMAGE_BYTES) return NextResponse.json({ error: 'Файл больше 1,5 МБ. Выберите фото поменьше.' }, { status: 413 });
  const bytes = new Uint8Array(await file.arrayBuffer());
  const mime = sniffImage(bytes);
  if (!mime) return NextResponse.json({ error: 'Нужен файл JPG, PNG или WebP' }, { status: 400 });
  const img = await db.siteImage.create({ data: { mime, data: bytes, size: bytes.length } });
  await logAdmin('Загружено фото', img.id, `${Math.round(bytes.length / 1024)} КБ`);
  return NextResponse.json({ ok: true, url: imgUrl(img.id) });
}
