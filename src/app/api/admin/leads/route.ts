import { NextResponse } from 'next/server';
import { db } from '@/server/db';
import { getCatalog } from '@/server/catalog';
import { cleanName, normalizePhone } from '@/server/antispam';
import { requireAdmin } from '@/server/admin';
import { calc, defaultSelection } from '@/lib/pricing';

export const dynamic = 'force-dynamic';

// Менеджер создаёт заявку вручную (клиент написал в WhatsApp, позвонил, пришёл с 2ГИС).
// Выбор потом уточняется анкетой: клиент заполняет её по ссылке или менеджер за него.
export async function POST(req: Request) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const b = await req.json().catch(() => null);
  const name = cleanName(b?.name);
  const phone = normalizePhone(b?.phone);
  if (!name) return NextResponse.json({ error: 'Укажите имя (2–60 символов)' }, { status: 400 });
  if (!phone) return NextResponse.json({ error: 'Проверьте номер телефона' }, { status: 400 });

  const cat = await getCatalog();
  const sel = { ...defaultSelection(cat), ev: 'other', guests: 100 };
  const r = calc(cat, sel);
  const source = typeof b?.source === 'string' && ['2gis', 'whatsapp', 'instagram', 'call', 'other'].includes(b.source) ? b.source : 'manual';
  const lead = await db.lead.create({
    data: {
      name, phone, eventId: 'other', guests: sel.guests, setId: sel.set, addonIds: [], dishIds: [],
      total: r.total, hall: r.hall?.id ?? '', source: `manual-${source}`, contactVia: 'whatsapp',
    },
  });
  return NextResponse.json({ id: lead.id });
}
