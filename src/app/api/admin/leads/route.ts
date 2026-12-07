import { NextResponse } from 'next/server';
import { logAdmin } from '@/server/adminlog';
import { requireAdmin } from '@/server/admin';
import { createManualLead } from '@/server/manual';

export const dynamic = 'force-dynamic';

// Менеджер создаёт заявку вручную (клиент написал в WhatsApp, позвонил, пришёл с 2ГИС).
export async function POST(req: Request) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const b = await req.json().catch(() => null);
  const lead = await createManualLead({ name: b?.name, phone: b?.phone, source: b?.source });
  if (!lead) return NextResponse.json({ error: 'Проверьте имя и номер телефона' }, { status: 400 });
  await logAdmin('Заявка создана вручную', lead.id);
  return NextResponse.json({ id: lead.id });
}
