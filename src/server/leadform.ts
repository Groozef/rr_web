// Анкета по заявке: клиент заполняет её по временной ссылке, менеджер может заполнить за клиента.
import { db } from './db';
import { getCatalog } from './catalog';
import { buildSelection, SelectionError } from './selection';
import { cleanVia } from '@/lib/phone';
import type { Selection } from '@/lib/types';
import { onFormFilled } from './events';

/** Статусы заявки. Править анкету может клиент, пока менеджер не подтвердил заявку. */
export const LEAD_STATUS: Record<string, string> = {
  new: 'Новая',
  form_sent: 'Анкета отправлена',
  form_filled: 'Анкета заполнена',
  in_work: 'В работе',
  confirmed: 'Подтверждена',
  cancelled: 'Отменена',
  archived: 'Архив',
};
export const LOCKED = new Set(['confirmed', 'cancelled', 'archived']);

export class FormError extends Error {}

/** Сохраняет анкету в заявку. by: client — меняет статус на «заполнена»; manager — статус не трогает. */
export async function saveLeadForm(leadId: string, input: { selection: unknown; contactVia?: unknown }, by: 'client' | 'manager') {
  const lead = await db.lead.findUnique({ where: { id: leadId } });
  if (!lead) throw new FormError('Заявка не найдена');
  if (by === 'client' && LOCKED.has(lead.status)) throw new FormError('Анкета закрыта: менеджер уже подтвердил заявку. Напишите менеджеру, если нужно что-то изменить.');

  const cat = await getCatalog({ all: true });
  let built;
  try { built = buildSelection(cat, input.selection); } catch (e) {
    throw new FormError(e instanceof SelectionError ? e.message : 'Проверьте выбор');
  }
  const { sel, evNote, result: r } = built;
  const via = cleanVia(input.contactVia);

  await db.lead.update({
    where: { id: leadId },
    data: {
      eventId: sel.ev, guests: sel.guests, setId: sel.set, hall: r.hall?.id ?? '',
      addonIds: sel.addons, dishIds: sel.dishes, total: r.total,
      picks: { picks: sel.picks ?? {}, custom: sel.custom ?? {}, notes: sel.notes ?? '' },
      eventNote: evNote || null,
      ...(via ? { contactVia: via } : {}),
      ...(by === 'client' ? { status: 'form_filled' } : {}),
    },
  });
  if (by === 'client') await onFormFilled(leadId);
  return { total: r.total };
}

/** Заявка → выбор для анкеты (то, что клиент уже указал на сайте или менеджер внёс). */
export function leadToSelection(lead: {
  eventId: string; guests: number; setId: string; hall: string; addonIds: string[]; dishIds: string[]; picks: unknown; eventNote: string | null;
}): Selection {
  const p = (lead.picks && typeof lead.picks === 'object' ? lead.picks : {}) as { picks?: Record<string, string[]>; custom?: Record<string, string>; notes?: string };
  return {
    ev: lead.eventId, guests: lead.guests, set: lead.setId, hall: lead.hall || undefined,
    addons: lead.addonIds, dishes: lead.dishIds,
    picks: p.picks ?? {}, custom: p.custom ?? {}, notes: p.notes ?? '', evNote: lead.eventNote ?? '',
  };
}
