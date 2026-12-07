import { NextResponse } from 'next/server';
import { db } from '@/server/db';
import { logAdmin } from '@/server/adminlog';
import { requireAdmin } from '@/server/admin';
import { createLink } from '@/server/links';
import { CONFIG } from '@/lib/config';

export const dynamic = 'force-dynamic';

// Менеджер отправляет клиенту анкету (блочная форма) по временной ссылке. Срок: CONFIG.formLinkTtlHours.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const { id } = await params;
  const lead = await db.lead.findUnique({ where: { id } });
  if (!lead) return NextResponse.json({ error: 'Заявка не найдена' }, { status: 404 });
  if (lead.status === 'confirmed' || lead.status === 'cancelled') return NextResponse.json({ error: 'Заявка закрыта: анкету отправлять не нужно' }, { status: 400 });

  const { token } = await createLink({ kind: 'form', payload: { leadId: id }, ttlMinutes: CONFIG.formLinkTtlHours * 60 });
  if (lead.status === 'new') await db.lead.update({ where: { id }, data: { status: 'form_sent' } });
  await logAdmin('Ссылка на анкету', id);
  return NextResponse.json({ url: `${new URL(req.url).origin}/s/${token}`, ttlHours: CONFIG.formLinkTtlHours });
}
