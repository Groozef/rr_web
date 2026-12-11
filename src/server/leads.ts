import { db } from './db';
import { callText, dayKey, parseCall } from '@/lib/callslots';
import { getCatalog } from './catalog';
import { crm, crmEnabled } from './integrations';
import { cleanName, hit, normalizePhone, sha, verifyFormToken, verifyTurnstile } from './antispam';
import { fmt } from '@/lib/pricing';
import { buildSelection } from './selection';
import { onCrmFailed, onNewLead } from './events';
import { getSite } from './site';
import { waLinkFor } from '@/lib/site';
import { CONSENT_VERSION } from '@/lib/consent';
import { picksSummary } from '@/lib/picks';
import { cleanVia } from '@/lib/phone';
import type { Selection } from '@/lib/types';

export type LeadInput = {
  name?: unknown;
  phone?: unknown;
  selection: Selection;
  source?: string;
  consent?: unknown;
  website?: unknown; // поле-ловушка: человек его не видит и не заполняет
  formToken?: unknown;
  turnstile?: unknown;
  contactVia?: unknown; // где удобно общаться: whatsapp,telegram,viber,call
  call?: unknown; // когда позвонить: { day: 'today' | 'tomorrow', slot: 0..3 }
};

/** Понятная пользователю ошибка (показываем текст). */
export class ValidationError extends Error {}
/** Похоже на бота: текст нейтральный, причину не раскрываем. */
export class SpamError extends Error {}

const GENERIC = 'Не удалось отправить заявку. Обновите страницу и попробуйте ещё раз.';

export async function createLead(input: LeadInput, ctx: { ip: string; ipHash: string }) {
  // 1) ловушка: боты заполняют все поля. Отвечаем «успехом», ничего не сохраняя
  if (typeof input.website === 'string' && input.website.trim() !== '') {
    return { id: 'ok', total: 0, waUrl: waLinkFor((await getSite()).whatsappPhone), fake: true as const };
  }

  // 2) подписанный токен формы (не раньше чем через пару секунд, не старше 2 часов, одноразовый) и Turnstile, если включён
  const tok = await verifyFormToken(input.formToken);
  if (tok !== 'ok') throw new SpamError(tok === 'fast' ? 'Слишком быстро. Проверьте данные и нажмите ещё раз.' : GENERIC);
  if (!(await verifyTurnstile(input.turnstile, ctx.ip))) throw new SpamError('Не удалось пройти проверку. Обновите страницу и попробуйте ещё раз.');

  // 3) согласие на обработку данных обязательно
  if (input.consent !== true) throw new ValidationError('Подтвердите согласие на обработку персональных данных');

  // 4) поля
  const name = cleanName(input.name);
  if (!name) throw new ValidationError('Укажите имя (буквами, 2–60 символов, без ссылок)');
  const phone = normalizePhone(input.phone);
  if (!phone) throw new ValidationError('Проверьте номер телефона');

  // 5) лимиты: на номер и глобальный (защита от заливки базы)
  const byPhone = await hit('lead:phone:' + sha(phone).slice(0, 24), 3, 86400);
  if (!byPhone.ok) throw new SpamError('С этого номера уже отправлено несколько заявок. Менеджер свяжется с вами, или напишите в WhatsApp.');
  const global = await hit('lead:global', 120, 3600);
  if (!global.ok) throw new SpamError('Сейчас очень много обращений. Напишите нам в WhatsApp.');

  const cat = await getCatalog();
  const s = input.selection;
  if (!s || typeof s !== 'object') throw new ValidationError('Не выбрано меню');
  let built;
  try { built = buildSelection(cat, s); } catch (e) { throw new ValidationError(e instanceof Error ? e.message : 'Проверьте выбор'); }
  const { sel, evNote, result: r } = built;
  const via = cleanVia(input.contactVia) || 'whatsapp';
  const call = parseCall(input.call);
  const callLine = call ? `Позвонить: ${callText(call)} (время Шымкента)` : null;
  const eventName = cat.events.find((e) => e.id === sel.ev)!.name;
  const hallName = r.hall?.name ?? '';

  // 6) дубль: та же заявка с того же номера за 10 минут не создаётся повторно
  const dup = await db.lead.findFirst({
    where: { phone, eventId: sel.ev, setId: sel.set, guests: sel.guests, createdAt: { gte: new Date(Date.now() - 10 * 60_000) } },
    select: { id: true, total: true },
  });

  const summary = [
    `Мероприятие: ${eventName}${evNote ? ` (${evNote})` : ''}`,
    `Гостей: ${sel.guests} (${r.tables} столов), ${hallName}`,
    `Меню: ${r.set?.name}`,
    ...picksSummary(r.set, sel),
    r.lines.length ? `Добавлено: ${r.lines.map((l) => l.label).join(', ')}` : null,
    `Итого ≈ ${fmt(r.total)}`,
    `Связь: ${via.split(',').join(', ')}`,
    callLine,
  ].filter(Boolean).join('\n');
  const waUrl = waLinkFor((await getSite()).whatsappPhone, `Здравствуйте! Меня зовут ${name}. Хочу получить консультацию.\n\n${summary}`);
  if (dup) return { id: dup.id, total: dup.total, waUrl };

  const lead = await db.lead.create({
    data: {
      name, phone, eventId: sel.ev, guests: sel.guests,
      setId: sel.set, addonIds: sel.addons, dishIds: sel.dishes,
      picks: { picks: sel.picks ?? {}, custom: sel.custom ?? {}, notes: [callLine, sel.notes].filter(Boolean).join(' · ') },
      total: r.total, hall: r.hall?.id ?? '', source: typeof input.source === 'string' ? input.source.slice(0, 40) : null,
      eventNote: evNote || null, contactVia: via,
      callDay: call ? dayKey(call.day) : null, callSlot: call ? call.slot : null,
      consentAt: new Date(), consentVersion: CONSENT_VERSION, ipHash: ctx.ipHash,
    },
  });

  await onNewLead({ id: lead.id, name, phone, event: eventName, eventNote: evNote, guests: sel.guests, total: r.total, set: r.set?.name ?? '', hall: r.hall?.name, via });

  // CRM не должна ронять заявку, но и теряться молча не должна. Ждём ответ (на Vercel функция замирает сразу после ответа,
  // и запрос «в фоне» мог не успеть уйти). Не получилось за 8 секунд: заявка остаётся, владельцу уходит сообщение.
  const none: { externalId: string | null } = { externalId: null };
  const sent = await Promise.race([
    crm.createLead({ id: lead.id, name, phone, event: eventName, guests: sel.guests, date: null, summary, total: r.total, hall: r.hall?.name, set: r.set?.name }).catch((e) => { console.error('[crm] failed', e); return none; }),
    new Promise<typeof none>((res) => setTimeout(() => res(none), 8000)),
  ]);
  if (sent.externalId) await db.lead.update({ where: { id: lead.id }, data: { crmId: sent.externalId } });
  else if (crmEnabled) await onCrmFailed({ id: lead.id, name });

  return { id: lead.id, total: r.total, waUrl };
}
