import { NextResponse } from 'next/server';
import { db } from '@/server/db';
import { requireAdmin } from '@/server/admin';
import { logAdmin } from '@/server/adminlog';
import { isPersona } from '@/lib/recommend';

export const dynamic = 'force-dynamic';

/** Портрет клиента для рекомендаций (null — сбросить). */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const { id } = await params;
  const b = (await req.json().catch(() => null)) as { persona?: unknown } | null;
  const persona = b?.persona === null ? null : isPersona(b?.persona) ? b!.persona : undefined;
  if (persona === undefined) return NextResponse.json({ error: 'Неверный портрет' }, { status: 400 });
  const res = await db.lead.updateMany({ where: { id }, data: { persona } });
  if (res.count !== 1) return NextResponse.json({ error: 'Заявка не найдена' }, { status: 404 });
  await logAdmin('Портрет клиента', id, persona ?? 'сброшен');
  return NextResponse.json({ ok: true });
}
