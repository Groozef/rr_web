import { db } from './db';
import { dayKey } from '@/lib/callslots';
import type { CallLead } from '@/lib/calllist';

/** Заявки с выбранным окном звонка: за последние 3 дня и вперёд, плюс все недозвоны. */
export async function fetchCallLeads(now: Date = new Date()): Promise<CallLead[]> {
  const since = dayKey('today', new Date(now.getTime() - 3 * 86_400_000));
  return (await db.lead.findMany({
    where: { callDay: { not: null }, OR: [{ callDay: { gte: since } }, { callResult: 'missed' }] },
    orderBy: [{ callDay: 'asc' }, { callSlot: 'asc' }, { createdAt: 'asc' }],
    select: { id: true, name: true, phone: true, guests: true, total: true, callSlot: true, callDay: true, callResult: true, event: { select: { name: true } } },
    take: 400,
  })) as CallLead[];
}
