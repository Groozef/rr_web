import { NextResponse } from 'next/server';
import { settlePayment } from '@/server/payments';

export const dynamic = 'force-dynamic';

// Только для демо-провайдера: «оплатить» на странице /pay/demo. С боевым провайдером этот маршрут закрыт.
export async function POST(req: Request) {
  if (process.env.PAYMENTS_PROVIDER !== 'demo') return NextResponse.json({ error: 'not enabled' }, { status: 404 });
  const { paymentId, ok } = await req.json();
  if (typeof paymentId !== 'string') return NextResponse.json({ error: 'paymentId' }, { status: 400 });
  await settlePayment({ paymentId, status: ok === false ? 'failed' : 'paid', method: 'kaspi' });
  return NextResponse.json({ ok: true });
}
