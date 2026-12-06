import { NextResponse } from 'next/server';
import { guard } from '@/server/antispam';
import { authorizeView } from '@/server/links';
import { FormError, saveLeadForm } from '@/server/leadform';

export const dynamic = 'force-dynamic';

// Клиент отправляет анкету по временной ссылке. Доступ: ссылка забрана ЭТИМ браузером (cookie) и не истекла.
export async function POST(req: Request) {
  const blocked = await guard(req, { name: 'form', limit: 40, windowSec: 3600, maxBytes: 20_000 });
  if (blocked) return blocked;
  const b = await req.json().catch(() => null);
  if (!b || typeof b.linkId !== 'string') return NextResponse.json({ error: 'Неверный запрос' }, { status: 400 });

  const auth = await authorizeView(b.linkId);
  if ('error' in auth) return NextResponse.json({ error: auth.error === 'expired' ? 'Срок ссылки истёк. Попросите менеджера отправить новую.' : 'Нет доступа' }, { status: 403 });
  const { link } = auth;
  const leadId = link.kind === 'form' && link.payload && typeof link.payload === 'object' ? (link.payload as { leadId?: string }).leadId : undefined;
  if (!leadId) return NextResponse.json({ error: 'Нет доступа' }, { status: 403 });

  try {
    const res = await saveLeadForm(leadId, { selection: b.selection, contactVia: b.contactVia }, 'client');
    return NextResponse.json({ ok: true, total: res.total });
  } catch (e) {
    if (e instanceof FormError) return NextResponse.json({ error: e.message }, { status: 400 });
    console.error('[form] failed', e);
    return NextResponse.json({ error: 'Не удалось сохранить анкету. Попробуйте ещё раз.' }, { status: 500 });
  }
}
