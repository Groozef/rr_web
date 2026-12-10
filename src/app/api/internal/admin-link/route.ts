import { NextResponse } from 'next/server';
import { bearerOk } from '@/server/secrets';
import { createLink } from '@/server/links';
import { siteUrl } from '@/server/bot';

export const dynamic = 'force-dynamic';

const ROLES: Record<string, string> = { owner: 'владелец', director: 'руководитель', manager: 'менеджер' };

// Бот просит одноразовую ссылку для входа в админку. Кому это можно (владелец, руководитель, менеджер), решает бот:
// он знает роли. Ссылка живёт 5 минут, открывается один раз, имя сотрудника попадает в журнал.
// Доступ: Authorization: Bearer <SITE_API_SECRET>.
export async function POST(req: Request) {
  if (!bearerOk(req, 'SITE_API_SECRET')) return NextResponse.json({ error: 'Нет доступа' }, { status: 401 });
  const b = (await req.json().catch(() => null)) as { name?: unknown; role?: unknown } | null;
  const role = typeof b?.role === 'string' ? b.role : '';
  if (!(role in ROLES)) return NextResponse.json({ error: 'Эта роль не входит в админку' }, { status: 403 });
  const name = (typeof b?.name === 'string' ? b.name : '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 40) || 'Сотрудник';
  const actor = `${name} (${ROLES[role]})`;
  const { token } = await createLink({ kind: 'admin', payload: { actor }, ttlMinutes: 5 });
  return NextResponse.json({ ok: true, url: `${siteUrl()}/admin/enter?t=${token}`, minutes: 5 });
}
