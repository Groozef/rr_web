import { NextResponse } from 'next/server';
import { bearerOk } from '@/server/secrets';
import { contractPdf } from '@/server/contract-file';
import { logAdmin } from '@/server/adminlog';

export const dynamic = 'force-dynamic';

// PDF договора для Telegram-бота: GET ?id=… Доступ: Bearer SITE_API_SECRET. Какая роль вправе просить файл, решает бот (владелец и руководитель).
export async function GET(req: Request) {
  if (!bearerOk(req, 'SITE_API_SECRET')) return NextResponse.json({ error: 'Нет доступа' }, { status: 401 });
  const id = new URL(req.url).searchParams.get('id') ?? '';
  if (!/^[a-z0-9]{10,40}$/i.test(id)) return NextResponse.json({ error: 'Неверный запрос' }, { status: 400 });
  const f = await contractPdf(id);
  if (!f) return NextResponse.json({ error: 'Договор не найден' }, { status: 404 });
  await logAdmin('PDF договора отправлен в Telegram', id);
  return new Response(Buffer.from(f.bytes), { headers: { 'Content-Type': 'application/pdf', 'X-Filename': encodeURIComponent(f.filename), 'Cache-Control': 'no-store' } });
}
