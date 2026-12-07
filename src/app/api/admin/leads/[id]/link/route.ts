import { NextResponse } from 'next/server';
import { db } from '@/server/db';
import { logAdmin } from '@/server/adminlog';
import { requireAdmin } from '@/server/admin';
import { createLink } from '@/server/links';
import { CONFIG } from '@/lib/config';

export const dynamic = 'force-dynamic';

// Менеджер отправляет клиенту его же расчёт одноразовой ссылкой (час), чтобы выбор не «гулял по рукам»
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const { id } = await params;
  const lead = await db.lead.findUnique({ where: { id } });
  if (!lead) return NextResponse.json({ error: 'Заявка не найдена' }, { status: 404 });

  const sel = { ev: lead.eventId, guests: lead.guests, set: lead.setId, hall: lead.hall || undefined, addons: lead.addonIds, dishes: lead.dishIds };
  const { token } = await createLink({ kind: 'cart', payload: sel });
  await logAdmin('Ссылка на расчёт', id);
  return NextResponse.json({ url: `${new URL(req.url).origin}/s/${token}`, ttlMinutes: CONFIG.linkTtlMinutes });
}
