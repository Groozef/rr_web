import { NextResponse } from 'next/server';
import { getAvailability, isDate } from '@/server/availability';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const from = p.get('from') ?? '';
  const to = p.get('to') ?? '';
  if (!isDate(from) || !isDate(to)) return NextResponse.json({ error: 'from/to: YYYY-MM-DD' }, { status: 400 });
  // не отдаём больше ~3 месяцев за раз
  if (Date.parse(to) - Date.parse(from) > 100 * 86400_000) return NextResponse.json({ error: 'Слишком большой период' }, { status: 400 });
  return NextResponse.json(await getAvailability(from, to));
}
