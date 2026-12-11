// Сопоставление оплаченных банкетов из iiko с заявками сайта. Чистые функции, без сети и базы.
export type IikoOrder = { id: string; phone: string; date: string; guests: number; sum: number }; // date: YYYY-MM-DD
export type LeadRef = { id: string; phone: string; crmId: string | null; name: string; eventDate: string | null };

/** Последние 10 цифр: «+7 701 123-45-67», «87011234567» и «7011234567» дают один ключ. */
export const phoneKey10 = (s: string) => s.replace(/[^0-9]/g, '').slice(-10);

const DAY = 86_400_000;
const dayDiff = (a: string, b: string) => Math.abs(Date.parse(a) - Date.parse(b)) / DAY;

/**
 * Какая заявка какому заказу iiko соответствует. Телефон совпал обязательно; если у заявки известна дата банкета,
 * заказ должен быть в пределах 3 суток от неё (один клиент мог заказывать и раньше). Нулевые суммы пропускаем.
 */
export function matchPaid(orders: IikoOrder[], leads: LeadRef[]): { order: IikoOrder; lead: LeadRef }[] {
  const byPhone = new Map<string, LeadRef[]>();
  for (const l of leads) {
    const k = phoneKey10(l.phone);
    if (k.length === 10) byPhone.set(k, [...(byPhone.get(k) ?? []), l]);
  }
  const out: { order: IikoOrder; lead: LeadRef }[] = [];
  for (const o of orders) {
    if (o.sum <= 0) continue;
    const cands = byPhone.get(phoneKey10(o.phone));
    if (!cands) continue;
    const lead = cands.find((l) => !l.eventDate || dayDiff(l.eventDate, o.date) <= 3);
    if (lead) out.push({ order: o, lead });
  }
  return out;
}
