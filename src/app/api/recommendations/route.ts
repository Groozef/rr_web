import { NextResponse } from 'next/server';
import { getScores } from '@/server/recommendations';

export const dynamic = 'force-dynamic';

// Веса позиций для мероприятия; правила применяются на клиенте (мгновенно реагируют на корзину)
export async function GET(req: Request) {
  const event = (new URL(req.url).searchParams.get('event') ?? '').slice(0, 40);
  return NextResponse.json({ scores: await getScores(event) });
}
