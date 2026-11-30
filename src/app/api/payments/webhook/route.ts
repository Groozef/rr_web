import { NextResponse } from 'next/server';
import { getProvider, settlePayment } from '@/server/payments';

export const dynamic = 'force-dynamic';

// Уведомление от банка/агрегатора об оплате. Подпись проверяет провайдер (parseWebhook).
export async function POST(req: Request) {
  const provider = getProvider();
  if (!provider) return NextResponse.json({ error: 'not enabled' }, { status: 404 });
  const event = await provider.parseWebhook(req).catch(() => null);
  if (!event) return NextResponse.json({ error: 'invalid' }, { status: 400 });
  await settlePayment(event);
  return NextResponse.json({ ok: true });
}
