import { NextResponse } from 'next/server';
import { db } from '@/server/db';
import { getSite } from '@/server/site';

export const dynamic = 'force-dynamic';

/** id организации из ссылки 2ГИС вида https://2gis.kz/shymkent/firm/70000001030294452 */
const gisFirmId = (url: string) => /\/firm\/(\d{8,20})/.exec(url)?.[1] ?? null;

/**
 * Раз в сутки (Vercel Cron) подтягивает рейтинг зала из 2ГИС.
 * Нужен бесплатный ключ 2ГИС (переменная GIS_API_KEY). Без ключа ничего не делает, рейтинг остаётся ручным.
 * Защита: Vercel присылает Authorization: Bearer $CRON_SECRET.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  const key = process.env.GIS_API_KEY;
  if (!key) return NextResponse.json({ skipped: 'GIS_API_KEY не задан' });

  const site = await getSite();
  const id = gisFirmId(site.gis);
  if (!id) return NextResponse.json({ skipped: 'в ссылке 2ГИС нет id организации' });

  const url = `https://catalog.api.2gis.com/3.0/items/byid?id=${id}&fields=items.reviews&key=${encodeURIComponent(key)}`;
  const res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(10000) }).catch(() => null);
  if (!res || !res.ok) return NextResponse.json({ error: `2ГИС ответил ${res?.status ?? 'ошибкой сети'}` }, { status: 502 });
  const reviews = (await res.json().catch(() => null))?.result?.items?.[0]?.reviews;
  const rating = Number(reviews?.general_rating);
  const count = Number(reviews?.general_review_count);
  // защита от мусора: рейтинг 1–5, оценок > 0
  if (!(rating >= 1 && rating <= 5) || !(count > 0)) return NextResponse.json({ error: 'нет рейтинга в ответе 2ГИС' }, { status: 502 });

  const rows = [
    { key: 'rating', value: rating.toFixed(1) },
    { key: 'ratingCount', value: String(Math.round(count)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') },
  ];
  for (const r of rows) await db.siteSetting.upsert({ where: { key: r.key }, update: { value: r.value }, create: r });
  return NextResponse.json({ ok: true, rating: rows[0].value, count: rows[1].value });
}
