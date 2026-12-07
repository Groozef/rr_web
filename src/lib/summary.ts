// Сводка для бота: чистая функция по строкам заявок и договоров. Базы здесь нет, поэтому её легко проверить тестом.
export type LeadRow = { id: string; name: string; event: string; guests: number; total: number; status: string; createdAt: Date };
export type ContractRow = { signerName: string | null; terms: unknown };

export type Summary = {
  counts: Record<string, number>; // по статусам, без архива
  newToday: number;
  waiting: number; // новые заявки, которым никто не ответил дольше WAIT_HOURS
  signed: number;
  upcoming: { date: string; title: string; hall: string; signer: string }[];
  recent: { id: string; name: string; event: string; guests: number; total: number; status: string; createdAt: string }[];
};

export const WAIT_HOURS = 2;

/** «ГГГГ-ММ-ДД» → «20.06.2027»; не дата → null. */
const ruDate = (iso: unknown) => (typeof iso === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.split('-').reverse().join('.') : null);

export function buildSummary(leads: LeadRow[], signedContracts: ContractRow[], now = new Date()): Summary {
  const live = leads.filter((l) => l.status !== 'archived' && l.status !== 'cancelled');
  const counts: Record<string, number> = {};
  for (const l of live) counts[l.status] = (counts[l.status] ?? 0) + 1;

  const startOfDay = new Date(now); startOfDay.setHours(0, 0, 0, 0);
  const today = now.toISOString().slice(0, 10);
  const upcoming = signedContracts
    .map((c) => {
      const t = (c.terms ?? {}) as { eventDate?: string; hallName?: string };
      return { iso: t.eventDate ?? '', date: ruDate(t.eventDate), hall: t.hallName ?? '', signer: c.signerName ?? '' };
    })
    .filter((c) => c.date && c.iso >= today)
    .sort((a, b) => a.iso.localeCompare(b.iso))
    .slice(0, 5)
    .map((c) => ({ date: c.date!, title: 'Банкет', hall: c.hall, signer: c.signer }));

  return {
    counts,
    newToday: live.filter((l) => l.createdAt >= startOfDay).length,
    waiting: live.filter((l) => l.status === 'new' && now.getTime() - l.createdAt.getTime() > WAIT_HOURS * 3_600_000).length,
    signed: signedContracts.length,
    upcoming,
    recent: [...live].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(0, 10)
      .map((l) => ({ id: l.id, name: l.name, event: l.event, guests: l.guests, total: l.total, status: l.status, createdAt: l.createdAt.toISOString() })),
  };
}
