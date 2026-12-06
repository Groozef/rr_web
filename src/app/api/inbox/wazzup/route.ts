import { NextResponse } from 'next/server';
import { timingSafeEqual } from 'node:crypto';
import { ingest } from '@/server/inbox';

export const dynamic = 'force-dynamic';

const same = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };

type WzMessage = { messageId?: string; channelId?: string; chatType?: string; chatId?: string; type?: string; text?: string; isEcho?: boolean; contact?: { name?: string; username?: string } };

// Веб-хук Wazzup: входящие сообщения клиентов. Адрес в Wazzup: https://ваш-сайт/api/inbox/wazzup?secret=<INBOX_WEBHOOK_SECRET>
// Формат сообщений сверяем с документацией Wazzup при подключении; лишнее игнорируем, ошибок Wazzup не возвращаем (иначе он повторяет).
// Каналы (какой номер — банкетный зал или рестобар): переменная WAZZUP_CHANNELS = {"<channelId>":"hall","<channelId2>":"resto"}
export async function POST(req: Request) {
  const secret = process.env.INBOX_WEBHOOK_SECRET;
  const given = new URL(req.url).searchParams.get('secret') ?? '';
  if (!secret || secret.length < 16 || !same(given, secret)) return NextResponse.json({ ok: false }, { status: 401 });
  const body = await req.json().catch(() => null);
  const messages: WzMessage[] = Array.isArray(body?.messages) ? body.messages.slice(0, 50) : [];
  let channels: Record<string, string> = {};
  try { channels = JSON.parse(process.env.WAZZUP_CHANNELS ?? '{}'); } catch {}

  let stored = 0;
  for (const m of messages) {
    if (m.isEcho || m.type !== 'text' || !m.text || !m.chatId) continue; // свои ответы и не текст пропускаем
    try {
      const r = await ingest({
        channel: m.chatType === 'instagram' ? 'instagram' : m.chatType === 'whatsapp' ? 'whatsapp' : 'other',
        venue: m.channelId ? channels[m.channelId] ?? null : null,
        contact: m.chatType === 'whatsapp' ? `+${m.chatId.replace(/\D/g, '')}` : m.contact?.username ? `@${m.contact.username}` : m.chatId,
        name: m.contact?.name ?? null, text: m.text, externalId: m.messageId ?? null,
      });
      if (r.stored) stored++;
    } catch (e) { console.error('[inbox] wazzup message failed', e instanceof Error ? e.message : e); }
  }
  return NextResponse.json({ ok: true, stored });
}
