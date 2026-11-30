import { db } from './db';
import { prepaymentAmount } from '@/lib/prepayment';

// ── Интерфейс провайдера (эквайринг) ─────────────────────────────────────────
// Реальный банк/агрегатор подключается отдельным классом: создать платёж, проверить подпись уведомления.
export type PaymentMethodId = 'visa' | 'mastercard' | 'kaspi' | 'halyk' | 'bcc';

export type WebhookEvent = { paymentId: string; status: 'paid' | 'failed'; method?: PaymentMethodId; externalId?: string };

export interface PaymentProvider {
  id: string;
  createPayment(input: { paymentId: string; leadId: string; amount: number; description: string; origin: string }): Promise<{ paymentUrl: string; externalId: string }>;
  /** Разбирает входящее уведомление провайдера и ПРОВЕРЯЕТ подпись. null — уведомление недействительно. */
  parseWebhook(req: Request): Promise<WebhookEvent | null>;
}

/** Демо: «банк» — наша страница /pay/demo, деньги не списываются. Нужен, чтобы показать сценарий. */
class DemoProvider implements PaymentProvider {
  id = 'demo';
  async createPayment(i: { paymentId: string; origin: string }) {
    return { paymentUrl: `${i.origin}/pay/demo?payment=${i.paymentId}`, externalId: `demo_${i.paymentId}` };
  }
  async parseWebhook() { return null; } // у демо нет внешних уведомлений, оплата подтверждается на /pay/demo
}

// TODO(банк/агрегатор): class HalykProvider / KaspiProvider / ... implements PaymentProvider

export function getProvider(): PaymentProvider | null {
  switch (process.env.PAYMENTS_PROVIDER) {
    case 'demo': return new DemoProvider();
    default: return null; // онлайн-оплата не подключена
  }
}

export class PaymentError extends Error {}

/** Создаёт платёж предоплаты по заявке. Сумму считаем сами из итога заявки, клиенту не доверяем. */
export async function startPayment(leadId: string, origin: string) {
  const provider = getProvider();
  if (!provider) throw new PaymentError('Онлайн-оплата пока не подключена');
  const lead = await db.lead.findUnique({ where: { id: leadId } });
  if (!lead) throw new PaymentError('Заявка не найдена');
  if (lead.status === 'prepaid') throw new PaymentError('Предоплата по этой заявке уже внесена');
  const amount = prepaymentAmount(lead.total);
  if (amount <= 0) throw new PaymentError('Нечего оплачивать');

  const payment = await db.payment.create({ data: { leadId, amount, provider: provider.id } });
  const { paymentUrl, externalId } = await provider.createPayment({
    paymentId: payment.id, leadId, amount, origin, description: `Предоплата за той, заявка ${lead.id}`,
  });
  await db.payment.update({ where: { id: payment.id }, data: { externalId } });
  return { paymentId: payment.id, paymentUrl, amount };
}

/**
 * Применяет результат оплаты (идемпотентно): платёж → paid/failed, заявка → prepaid,
 * а дата в календаре закрепляется за гостем (Booking booked), если дата и зал известны.
 */
export async function settlePayment(ev: WebhookEvent) {
  const payment = await db.payment.findUnique({ where: { id: ev.paymentId } });
  if (!payment || payment.status !== 'pending') return payment; // уже обработан или неизвестен
  const updated = await db.payment.update({
    where: { id: payment.id },
    data: { status: ev.status, method: ev.method, externalId: ev.externalId ?? payment.externalId, paidAt: ev.status === 'paid' ? new Date() : null },
  });
  if (ev.status !== 'paid') return updated;

  const lead = await db.lead.update({ where: { id: payment.leadId }, data: { status: 'prepaid' } });
  if (lead.date && lead.hall) {
    await db.booking.upsert({
      where: { date_hallId: { date: lead.date, hallId: lead.hall } },
      update: { status: 'booked', source: 'site' },
      create: { date: lead.date, hallId: lead.hall, status: 'booked', source: 'site' },
    });
  }
  return updated;
}
