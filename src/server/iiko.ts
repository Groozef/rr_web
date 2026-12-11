// iiko: ТОЛЬКО ЧТЕНИЕ. Оплаченные банкеты за период (отчёт по продажам). Подключается переменными IIKO_BASE, IIKO_LOGIN, IIKO_PASSWORD.
// Любая ошибка даёт null: сбой iiko не должен ничего ломать, он только откладывает автоматическое закрытие сделки.
import { createHash } from 'node:crypto';
import type { IikoOrder } from '@/lib/iikomatch';

export const iikoEnabled = () => !!process.env.IIKO_BASE && !!process.env.IIKO_LOGIN && !!process.env.IIKO_PASSWORD;

export async function fetchBanquetOrders(from: string, to: string): Promise<IikoOrder[] | null> {
  if (!iikoEnabled()) return null;
  const base = process.env.IIKO_BASE!.replace(/\/$/, '');
  const pass = createHash('sha1').update(process.env.IIKO_PASSWORD!).digest('hex');
  let key = '';
  try {
    const auth = await fetch(`${base}/auth?login=${encodeURIComponent(process.env.IIKO_LOGIN!)}&pass=${pass}`, { signal: AbortSignal.timeout(8000) });
    if (!auth.ok) return null;
    key = (await auth.text()).trim();
    const body = {
      reportType: 'SALES', buildSummary: 'false',
      groupByRowFields: ['UniqOrderId.Id', 'Banquet', 'Delivery.CustomerPhone', 'OpenDate.Typed'],
      aggregateFields: ['GuestNum', 'DishDiscountSumInt'],
      filters: { 'OpenDate.Typed': { filterType: 'DateRange', from, to, includeLow: 'true', includeHigh: 'true' } },
    };
    const res = await fetch(`${base}/v2/reports/olap?key=${key}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(20000) });
    if (!res.ok) return null;
    const rows = ((await res.json()) as { data?: Record<string, unknown>[] }).data ?? [];
    return rows
      .filter((r) => String(r.Banquet).toUpperCase() === 'TRUE' && r['Delivery.CustomerPhone'])
      .map((r) => ({ id: String(r['UniqOrderId.Id']), phone: String(r['Delivery.CustomerPhone']), date: String(r['OpenDate.Typed']).slice(0, 10), guests: Number(r.GuestNum) || 0, sum: Math.round(Number(r.DishDiscountSumInt) || 0) }));
  } catch (e) {
    console.error('[iiko] failed', e instanceof Error ? e.message : e);
    return null;
  } finally {
    if (key) await fetch(`${base}/logout?key=${key}`, { signal: AbortSignal.timeout(5000) }).catch(() => {});
  }
}
