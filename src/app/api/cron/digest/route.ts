import { NextResponse } from 'next/server';
import { bearerOk } from '@/server/secrets';
import { runDigest } from '@/server/tasks';

export const dynamic = 'force-dynamic';

// Запускается по расписанию (Vercel Cron или внешний планировщик): /api/cron/digest?slot=morning|noon|evening
// Доступ по заголовку Authorization: Bearer <CRON_SECRET>.
export async function GET(req: Request) {
  if (!bearerOk(req, 'CRON_SECRET')) return NextResponse.json({ error: 'Нет доступа' }, { status: 401 });
  const slot = new URL(req.url).searchParams.get('slot');
  if (slot !== 'morning' && slot !== 'noon' && slot !== 'evening') return NextResponse.json({ error: 'slot: morning | noon | evening' }, { status: 400 });
  return NextResponse.json(await runDigest(slot));
}
