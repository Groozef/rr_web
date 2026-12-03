import { NextResponse } from 'next/server';
import { getScores } from '@/server/recommendations';
import { guard } from '@/server/antispam';

export const dynamic = 'force-dynamic';

// Веса позиций для мероприятия; правила применяются на клиенте (мгновенно реагируют на корзину)
export async function GET(req: Request) {
  const blocked = await guard(req, { name: 'rec', limit: 120, windowSec: 600, origin: false });
  if (blocked) return blocked;
  const event = (new URL(req.url).searchParams.get('event') ?? '').slice(0, 40);
  return NextResponse.json({ scores: await getScores(event) });
}
