import { NextResponse } from 'next/server';
import { PaymentError, startPayment } from '@/server/payments';

export const dynamic = 'force-dynamic';

// Создать платёж предоплаты по заявке: { leadId } → { paymentUrl, amount }
export async function POST(req: Request) {
  try {
    const { leadId } = await req.json();
    if (typeof leadId !== 'string' || !leadId) return NextResponse.json({ error: 'leadId обязателен' }, { status: 400 });
    const origin = new URL(req.url).origin;
    const res = await startPayment(leadId, origin);
    return NextResponse.json({ paymentUrl: res.paymentUrl, amount: res.amount });
  } catch (e) {
    if (e instanceof PaymentError) return NextResponse.json({ error: e.message }, { status: 400 });
    console.error(e);
    return NextResponse.json({ error: 'Не удалось создать платёж' }, { status: 500 });
  }
}
