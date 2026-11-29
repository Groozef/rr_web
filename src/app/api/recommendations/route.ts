import { NextResponse } from 'next/server';
import { recommend } from '@/server/recommendations';
import { clampGuests } from '@/lib/pricing';

export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const list = await recommend({
    eventId: p.get('event') ?? '',
    setId: p.get('set') ?? '',
    guests: clampGuests(Number(p.get('guests') ?? 100)),
    exclude: (p.get('exclude') ?? '').split(',').filter(Boolean),
    limit: Number(p.get('limit') ?? 3),
  });
  return NextResponse.json(list);
}
