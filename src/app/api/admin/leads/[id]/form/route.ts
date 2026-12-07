import { NextResponse } from 'next/server';
import { logAdmin } from '@/server/adminlog';
import { requireAdmin } from '@/server/admin';
import { FormError, saveLeadForm } from '@/server/leadform';

export const dynamic = 'force-dynamic';

// Менеджер заполняет анкету за клиента (на консультации).
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const { id } = await params;
  const b = await req.json().catch(() => null);
  if (!b) return NextResponse.json({ error: 'Неверный запрос' }, { status: 400 });
  try {
    const res = await saveLeadForm(id, { selection: b.selection, contactVia: b.contactVia }, 'manager');
    await logAdmin('Анкета заполнена менеджером', id);
    return NextResponse.json({ ok: true, total: res.total });
  } catch (e) {
    if (e instanceof FormError) return NextResponse.json({ error: e.message }, { status: 400 });
    console.error('[admin form] failed', e);
    return NextResponse.json({ error: 'Не удалось сохранить' }, { status: 500 });
  }
}
