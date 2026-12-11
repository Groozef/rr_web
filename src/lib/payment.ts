// Предоплата по договору: проверка ввода менеджера.
import { IMG_URL } from './image';

export const PAY_METHODS = [
  ['kaspi', 'Kaspi'],
  ['cash', 'Наличные'],
  ['terminal', 'Касса / терминал'],
  ['transfer', 'Перевод'],
] as const;
export type PayMethod = (typeof PAY_METHODS)[number][0];
export const payMethodLabel = (m: string) => PAY_METHODS.find((x) => x[0] === m)?.[1] ?? m;

export type PaymentInput = { amount: number; method: PayMethod; note: string | null; receiptUrl: string | null };

export function parsePayment(body: unknown): { data: PaymentInput } | { error: string } {
  const x = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const amount = Number(String(x.amount ?? '').replace(/[^0-9]/g, ''));
  if (!Number.isInteger(amount) || amount < 1000 || amount > 500_000_000) return { error: 'Сумма: целое число от 1 000 ₸' };
  const method = PAY_METHODS.find((m) => m[0] === x.method)?.[0];
  if (!method) return { error: 'Выберите способ оплаты' };
  const note = typeof x.note === 'string' ? x.note.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 200) : '';
  const receipt = typeof x.receiptUrl === 'string' ? x.receiptUrl.trim() : '';
  if (receipt && !IMG_URL.test(receipt)) return { error: 'Чек: загрузите фото через кнопку' };
  return { data: { amount, method, note: note || null, receiptUrl: receipt || null } };
}
