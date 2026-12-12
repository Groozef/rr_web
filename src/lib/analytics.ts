// Аналитика для владельца: чистая функция по строкам заявок, договоров, платежей и журнала рекомендаций.
export type ALead = { id: string; createdAt: Date; status: string; total: number; guests: number; eventId: string; callSlot: number | null; callResult: string | null; source: string | null };
export type AContract = { leadId: string | null; status: string; terms: unknown; signedAt: Date | null };
export type APayment = { contractId: string; amount: number; createdAt: Date };
export type ALog = { type: string; payload: unknown };

export type Analytics = {
  period: { days: number; leads: number };
  funnel: { label: string; n: number; pct: number }[]; // от заявок к оплате
  money: { signedTotal: number; prepaid: number; pending: number; avgCheck: number; avgGuests: number };
  byEvent: { id: string; n: number; avgGuests: number; avgTotal: number; signed: number }[];
  bySource: { name: string; n: number }[];
  calls: { slot: number; n: number; reached: number; missed: number; rate: number | null }[];
  recs: { key: string; shown: number; clicks: number; ctr: number }[];
  weekly: { week: string; leads: number }[];
};

const pct = (a: number, b: number) => (b ? Math.round((a / b) * 1000) / 10 : 0);
const mondayOf = (d: Date) => { const x = new Date(d); x.setUTCHours(0, 0, 0, 0); x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7)); return x.toISOString().slice(0, 10); };

export function buildAnalytics(a: { leads: ALead[]; contracts: AContract[]; payments: APayment[]; logs: ALog[]; contractIdToLead?: Record<string, string | null>; days?: number }): Analytics {
  const { leads, contracts, payments, logs, days = 90 } = a;
  const signed = contracts.filter((c) => c.status === 'signed');
  const signedLeadIds = new Set(signed.map((c) => c.leadId).filter(Boolean) as string[]);
  const prepaidContracts = new Set(payments.map((p) => p.contractId));
  const prepaidLeadIds = new Set<string>();
  for (const [cid, lid] of Object.entries(a.contractIdToLead ?? {})) if (lid && prepaidContracts.has(cid)) prepaidLeadIds.add(lid);

  const total = (c: AContract) => Number(((c.terms ?? {}) as { total?: number }).total) || 0;
  const signedTotal = signed.reduce((s, c) => s + total(c), 0);
  const prepaid = payments.reduce((s, p) => s + p.amount, 0);
  const worked = leads.filter((l) => l.status !== 'new' && l.status !== 'archived' && l.status !== 'cancelled').length;
  const n = leads.length;

  const funnel = [
    { label: 'Заявки', n },
    { label: 'Взяты в работу', n: worked },
    { label: 'Договор подписан', n: signedLeadIds.size },
    { label: 'Предоплата получена', n: prepaidLeadIds.size },
  ].map((f) => ({ ...f, pct: pct(f.n, n) }));

  const byEventMap = new Map<string, ALead[]>();
  for (const l of leads) byEventMap.set(l.eventId, [...(byEventMap.get(l.eventId) ?? []), l]);
  const byEvent = [...byEventMap.entries()].map(([id, ls]) => ({
    id, n: ls.length, avgGuests: Math.round(ls.reduce((s, l) => s + l.guests, 0) / ls.length), avgTotal: Math.round(ls.reduce((s, l) => s + l.total, 0) / ls.length),
    signed: ls.filter((l) => signedLeadIds.has(l.id)).length,
  })).sort((x, y) => y.n - x.n);

  const src = new Map<string, number>();
  for (const l of leads) { const k = l.source || 'сайт'; src.set(k, (src.get(k) ?? 0) + 1); }

  const calls = [0, 1, 2, 3].map((slot) => {
    const ls = leads.filter((l) => l.callSlot === slot);
    const reached = ls.filter((l) => l.callResult === 'reached').length, missed = ls.filter((l) => l.callResult === 'missed').length;
    return { slot, n: ls.length, reached, missed, rate: reached + missed ? pct(reached, reached + missed) : null };
  });

  const rc = new Map<string, { shown: number; clicks: number }>();
  for (const e of logs) {
    const key = (e.payload as { key?: unknown } | null)?.key;
    if (typeof key !== 'string' || (e.type !== 'rec_shown' && e.type !== 'rec_click')) continue;
    const r = rc.get(key) ?? { shown: 0, clicks: 0 };
    if (e.type === 'rec_shown') r.shown++; else r.clicks++;
    rc.set(key, r);
  }
  const recs = [...rc.entries()].map(([key, r]) => ({ key, ...r, ctr: pct(r.clicks, r.shown) })).sort((x, y) => y.shown - x.shown).slice(0, 10);

  const wk = new Map<string, number>();
  for (const l of leads) { const k = mondayOf(l.createdAt); wk.set(k, (wk.get(k) ?? 0) + 1); }
  const weekly = [...wk.entries()].sort(([x], [y]) => x.localeCompare(y)).map(([week, leads]) => ({ week, leads }));

  return {
    period: { days, leads: n }, funnel,
    money: { signedTotal, prepaid, pending: Math.max(0, signedTotal - prepaid), avgCheck: n ? Math.round(leads.reduce((s, l) => s + l.total, 0) / n) : 0, avgGuests: n ? Math.round(leads.reduce((s, l) => s + l.guests, 0) / n) : 0 },
    byEvent, bySource: [...src.entries()].map(([name, c]) => ({ name, n: c })).sort((x, y) => y.n - x.n), calls, recs, weekly,
  };
}
