import { NextResponse } from 'next/server';
import { getCatalog } from '@/server/catalog';
import { guard } from '@/server/antispam';
import { createLink } from '@/server/links';
import { defaultSelection } from '@/lib/pricing';
import { sanitize } from '@/modules/configurator/serialize';
import { CONFIG } from '@/lib/config';

export const dynamic = 'force-dynamic';

// Клиент делится своим выбором: создаём ОДНОРАЗОВУЮ ссылку на час. Сам выбор в адрес не попадает.
export async function POST(req: Request) {
  const blocked = await guard(req, { name: 'share', limit: 12, windowSec: 3600, maxBytes: 5_000 });
  if (blocked) return blocked;
  const body = await req.json().catch(() => null);
  if (!body || typeof body.selection !== 'object') return NextResponse.json({ error: 'Неверный запрос' }, { status: 400 });

  const cat = await getCatalog({ all: true });
  const sel = { ...defaultSelection(cat), ...sanitize(body.selection, cat) };
  const { token } = await createLink({ kind: 'cart', payload: sel });
  return NextResponse.json({ url: `${new URL(req.url).origin}/s/${token}`, ttlMinutes: CONFIG.linkTtlMinutes });
}
