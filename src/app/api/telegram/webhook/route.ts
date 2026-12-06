import { NextResponse } from 'next/server';
import { timingSafeEqual } from 'node:crypto';
import { db } from '@/server/db';
import { esc, findTgUser, tgAnswer, tgEdit, tgSend, openApp } from '@/server/telegram';
import { messageToLead } from '@/server/inbox';

export const dynamic = 'force-dynamic';

const same = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };

// Веб-хук бота. Telegram подписывает запросы секретом (заголовок x-telegram-bot-api-secret-token).
export async function POST(req: Request) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!secret || !same(req.headers.get('x-telegram-bot-api-secret-token') ?? '', secret)) return NextResponse.json({ ok: false }, { status: 401 });
  const u = await req.json().catch(() => null);
  if (!u) return NextResponse.json({ ok: true });

  // сообщения: /start показывает Telegram ID, чтобы руководитель мог добавить сотрудника
  const m = u.message;
  if (m?.text && m.chat?.id) {
    const chat = String(m.chat.id);
    const name = [m.from?.first_name, m.from?.last_name].filter(Boolean).join(' ') || 'сотрудник';
    const user = await findTgUser(String(m.from?.id ?? chat), name);
    if (user) {
      await tgSend(chat, `Здравствуйте, ${esc(user.name)}! Вы в системе Royal Rose (${user.role === 'owner' ? 'руководитель' : 'менеджер'}).`, [[openApp('Открыть заявки', '/admin')], [openApp('Задачи', '/admin/tasks')]]);
    } else {
      await tgSend(chat, `Ваш Telegram ID: <code>${esc(String(m.from?.id ?? chat))}</code>\nПередайте его руководителю, чтобы вас добавили в систему.`);
    }
  }

  // кнопки под уведомлениями: take:<leadId> — взять заявку в работу
  const cb = u.callback_query;
  if (cb?.data && cb.from?.id) {
    const user = await findTgUser(String(cb.from.id), cb.from.first_name ?? 'сотрудник');
    if (!user) { await tgAnswer(cb.id, 'Нет доступа'); return NextResponse.json({ ok: true }); }
    const [kind, id] = String(cb.data).split(':');
    if (kind === 'take' && id) {
      const res = await db.lead.updateMany({ where: { id, status: { in: ['new', 'form_sent'] } }, data: { status: 'in_work' } });
      await tgAnswer(cb.id, res.count ? 'Заявка взята в работу' : 'Уже в работе или закрыта');
      if (res.count && cb.message?.chat?.id) await tgEdit(String(cb.message.chat.id), cb.message.message_id, `${cb.message.text ?? ''}\n\n✅ В работе: ${esc(user.name)}`);
    } else if (kind === 'mk' && id) {
      // из входящего сообщения — в заявку
      const r = await messageToLead(id);
      await tgAnswer(cb.id, r ? (r.existing ? 'Заявка уже создана' : 'Заявка создана') : 'Не удалось создать');
      if (r && cb.message?.chat?.id) await tgSend(String(cb.message.chat.id), `Заявка создана. Отправьте клиенту анкету.`, [[openApp('Открыть заявку', `/admin/leads/${r.id}`)]]);
    } else if (kind === 'ar' && id) {
      await db.inboxMessage.updateMany({ where: { id }, data: { status: 'archived' } });
      await tgAnswer(cb.id, 'В архиве');
    } else {
      await tgAnswer(cb.id);
    }
  }
  return NextResponse.json({ ok: true });
}
