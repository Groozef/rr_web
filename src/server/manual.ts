import { db } from './db';
import { getCatalog } from './catalog';
import { cleanName, normalizePhone } from './antispam';
import { calc, defaultSelection } from '@/lib/pricing';

export const SOURCES = ['2gis', 'whatsapp', 'instagram', 'call', 'other'];

/**
 * Заявка, созданная менеджером или из входящего сообщения. Выбор потом уточняется анкетой.
 * Телефон нормализуем; если это не телефон (ник в Instagram), сохраняем как есть с пометкой.
 */
export async function createManualLead(input: { name: unknown; phone: unknown; source?: unknown }) {
  const name = cleanName(input.name) ?? 'Без имени';
  const phone = normalizePhone(input.phone) ?? (typeof input.phone === 'string' && input.phone.trim() ? input.phone.trim().slice(0, 40) : null);
  if (!phone) return null;
  const cat = await getCatalog({ all: true });
  const sel = { ...defaultSelection(cat), ev: 'other', guests: 100 };
  const r = calc(cat, sel);
  const source = typeof input.source === 'string' && SOURCES.includes(input.source) ? input.source : 'manual';
  return db.lead.create({
    data: {
      name, phone, eventId: 'other', guests: sel.guests, setId: sel.set, addonIds: [], dishIds: [],
      total: r.total, hall: r.hall?.id ?? '', source: `manual-${source}`, contactVia: source === 'instagram' ? 'call' : 'whatsapp',
    },
  });
}
