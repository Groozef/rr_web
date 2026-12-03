import { db } from './db';
import { getCatalog } from './catalog';
import { crm } from './integrations';
import { calc, clampGuests, fmt } from '@/lib/pricing';
import { waLink } from '@/lib/contact';
import { dateState } from '@/lib/availability';
import { getAvailability } from './availability';
import type { Selection } from '@/lib/types';

export type LeadInput = { name: string; phone: string; selection: Selection; source?: string };

export class ValidationError extends Error {}

export async function createLead(input: LeadInput) {
  const name = input.name?.trim().slice(0, 80);
  const phone = (input.phone ?? '').replace(/[^\d+]/g, '');
  if (!name) throw new ValidationError('Укажите имя');
  if (phone.replace(/\D/g, '').length < 10) throw new ValidationError('Проверьте номер телефона');

  const cat = await getCatalog();
  const s = input.selection;
  if (!s.ev) throw new ValidationError('Выберите мероприятие');
  if (!cat.events.some((e) => e.id === s.ev)) throw new ValidationError('Неизвестное мероприятие');
  if (!cat.sets.some((x) => x.id === s.set)) throw new ValidationError('Неизвестное меню');

  // Пересчитываем на сервере и берём только существующие позиции — клиенту не доверяем
  const sel: Selection = {
    ev: s.ev,
    set: s.set,
    guests: clampGuests(s.guests),
    date: /^\d{4}-\d{2}-\d{2}$/.test(s.date) ? s.date : '',
    hall: cat.halls.some((h) => h.id === s.hall && h.capacity) ? s.hall : undefined,
    addons: s.addons.filter((id) => cat.addons.some((a) => a.id === id)),
    dishes: s.dishes.filter((id) => cat.dishes.some((d) => d.id === id)),
  };
  const r = calc(cat, sel);
  if (sel.date) {
    const av = await getAvailability(sel.date, sel.date);
    if (dateState(av, sel.date, cat.halls, sel.guests) !== 'free') {
      throw new ValidationError('Эта дата уже занята. Выберите другую дату в календаре');
    }
  }
  const eventName = cat.events.find((e) => e.id === sel.ev)!.name;
  const hallName = r.hall?.name ?? '';

  const lead = await db.lead.create({
    data: {
      name, phone, eventId: sel.ev, guests: sel.guests,
      date: sel.date ? new Date(sel.date) : null,
      setId: sel.set, addonIds: sel.addons, dishIds: sel.dishes,
      total: r.total, hall: r.hall?.id ?? '', source: input.source ?? null,
    },
  });

  const summary = [
    `Мероприятие: ${eventName}`,
    `Гостей: ${sel.guests} (${r.tables} столов), ${hallName}`,
    sel.date ? `Дата: ${sel.date}` : null,
    `Меню: ${r.set?.name}`,
    r.lines.length ? `Добавлено: ${r.lines.map((l) => l.label).join(', ')}` : null,
    `Итого ≈ ${fmt(r.total)}`,
  ].filter(Boolean).join('\n');

  // CRM не должна ронять заявку: ошибки логируем
  crm
    .createLead({ id: lead.id, name, phone, event: eventName, guests: sel.guests, date: sel.date || null, summary, total: r.total })
    .then(async ({ externalId }) => {
      if (externalId) await db.lead.update({ where: { id: lead.id }, data: { crmId: externalId } });
    })
    .catch((e) => console.error('[crm] failed', e));

  const waUrl = waLink(`Здравствуйте! Меня зовут ${name}. Хочу узнать свободные даты.\n\n${summary}`);
  return { id: lead.id, total: r.total, waUrl };
}
