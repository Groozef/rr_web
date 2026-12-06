import { NextResponse } from 'next/server';
import { timingSafeEqual } from 'node:crypto';
import { db } from '@/server/db';
import { parseStageEvents, stageLabel } from '@/lib/amo-events';

export const dynamic = 'force-dynamic';

const same = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };

// Веб-хук amoCRM: смена этапа сделки. В amoCRM: Настройки → Интеграции → Веб-хуки → адрес
// https://ваш-сайт/api/amo/webhook?secret=<AMO_WEBHOOK_SECRET>, событие «Смена статуса сделки».
// Контакт и этап главнее в CRM: мы только запоминаем этап у сделки, привязанной к нашей заявке (по crmId).
export async function POST(req: Request) {
  const secret = process.env.AMO_WEBHOOK_SECRET;
  if (!secret || secret.length < 16 || !same(new URL(req.url).searchParams.get('secret') ?? '', secret)) return NextResponse.json({ ok: false }, { status: 401 });
  const text = await req.text();
  if (text.length > 100_000) return NextResponse.json({ ok: false }, { status: 413 });
  let updated = 0;
  for (const e of parseStageEvents(new URLSearchParams(text))) {
    const r = await db.lead.updateMany({ where: { crmId: e.leadId }, data: { crmStage: stageLabel(e.statusId) } });
    updated += r.count;
  }
  return NextResponse.json({ ok: true, updated });
}
