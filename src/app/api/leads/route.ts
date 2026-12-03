import { NextResponse } from 'next/server';
import { createLead, SpamError, ValidationError } from '@/server/leads';
import { clientIp, guard, hit, ipHash } from '@/server/antispam';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  // Источник запроса, размер тела, лимит по IP: 20 попыток в час и 60 в сутки (с запасом для офисов и мобильных сетей с общим IP;
  // точнее ограничивают токен формы, поле-ловушка и лимит на один номер)
  const blocked = (await guard(req, { name: 'lead', limit: 20, windowSec: 3600, maxBytes: 20_000 }))
    ?? (await (async () => {
      const day = await hit('lead-day:ip:' + ipHash(req), 60, 86400);
      return day.ok ? null : NextResponse.json({ error: 'Слишком много запросов. Попробуйте позже.' }, { status: 429 });
    })());
  if (blocked) return blocked;

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') return NextResponse.json({ error: 'Неверный запрос' }, { status: 400 });

  try {
    const res = await createLead(body, { ip: clientIp(req), ipHash: ipHash(req) });
    return NextResponse.json({ id: res.id, total: res.total, waUrl: res.waUrl });
  } catch (e) {
    if (e instanceof ValidationError) return NextResponse.json({ error: e.message }, { status: 400 });
    if (e instanceof SpamError) return NextResponse.json({ error: e.message }, { status: 429 });
    console.error(e);
    return NextResponse.json({ error: 'Не удалось сохранить заявку' }, { status: 500 });
  }
}
