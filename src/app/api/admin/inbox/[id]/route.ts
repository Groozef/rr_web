import { NextResponse } from 'next/server';
import { db } from '@/server/db';
import { requireAdmin } from '@/server/admin';
import { messageToLead, setCategory } from '@/server/inbox';
import { CATEGORY_LABEL, type Category } from '@/lib/classify';

export const dynamic = 'force-dynamic';

// Действия менеджера над входящим: создать заявку, в архив, вернуть из архива, поменять категорию.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const { id } = await params;
  const b = await req.json().catch(() => null);
  const action = b?.action;
  if (action === 'lead') {
    const r = await messageToLead(id);
    return r ? NextResponse.json(r) : NextResponse.json({ error: 'Не удалось создать заявку' }, { status: 400 });
  }
  if (action === 'archive' || action === 'restore') {
    await db.inboxMessage.updateMany({ where: { id }, data: { status: action === 'archive' ? 'archived' : 'new' } });
    return NextResponse.json({ ok: true });
  }
  if (action === 'category' && typeof b.category === 'string' && b.category in CATEGORY_LABEL) {
    await setCategory(id, b.category as Category);
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: 'Неизвестное действие' }, { status: 400 });
}

// Окончательное удаление: только из архива.
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const { id } = await params;
  const res = await db.inboxMessage.deleteMany({ where: { id, status: 'archived' } });
  return res.count ? NextResponse.json({ ok: true }) : NextResponse.json({ error: 'Удалять можно только из архива' }, { status: 400 });
}
