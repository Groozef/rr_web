// Входящие сообщения (WhatsApp через Wazzup, Instagram): сортируем и решаем, кого и о чём уведомлять.
import { db } from './db';
import { classify, CATEGORY_LABEL, isLead, type Category } from '@/lib/classify';
import { esc, notify, openApp } from './telegram';
import { createManualLead } from './manual';

export type Incoming = { channel: 'whatsapp' | 'instagram' | 'other'; venue?: string | null; contact: string; name?: string | null; text: string; externalId?: string | null };

const clean = (s: unknown, max: number) => (typeof s === 'string' ? s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, max) : '');

/** Принять сообщение: сохранить, отсортировать, при необходимости уведомить. Повтор того же externalId игнорируется. */
export async function ingest(m: Incoming) {
  const text = clean(m.text, 2000);
  const contact = clean(m.contact, 80);
  if (!text || !contact) return { stored: false as const, reason: 'empty' };
  if (m.externalId && (await db.inboxMessage.findUnique({ where: { externalId: m.externalId }, select: { id: true } }))) return { stored: false as const, reason: 'duplicate' };

  const v = classify(text);
  // заведомый спам сразу в архив, чтобы не мусорить в списке
  const status = v.category === 'spam' && v.confidence >= 80 ? 'archived' : 'new';
  const msg = await db.inboxMessage.create({
    data: { channel: m.channel, venue: m.venue ?? null, contact, name: clean(m.name, 80) || null, text, category: v.category, confidence: v.confidence, status, externalId: m.externalId ?? null },
  });

  if (isLead(v.category) && v.confidence >= 60) {
    // одно уведомление на человека в сутки: следующие сообщения того же клиента не дублируем
    const recent = await db.inboxMessage.count({
      where: { contact, id: { not: msg.id }, createdAt: { gte: new Date(Date.now() - 24 * 3600_000) }, category: { in: ['lead_banquet', 'lead_resto'] } },
    });
    if (!recent) {
      await notify(
        `💬 <b>${esc(CATEGORY_LABEL[v.category])}</b> · ${esc(m.channel)}${m.venue ? ` · ${m.venue === 'resto' ? 'рестобар' : 'банкетный зал'}` : ''}\n${esc(msg.name ?? '')} ${esc(contact)}\n\n«${esc(text.slice(0, 300))}»`,
        { rows: [[{ text: '➕ Создать заявку', data: `mk:${msg.id}` }, { text: '🗂 В архив', data: `ar:${msg.id}` }], [openApp('Входящие', '/admin/inbox')]] },
      );
    }
  }
  return { stored: true as const, id: msg.id, category: v.category };
}

/** Из входящего — в заявку (карточка в нашей базе; дальше менеджер шлёт анкету). */
export async function messageToLead(id: string) {
  const msg = await db.inboxMessage.findUnique({ where: { id } });
  if (!msg) return null;
  if (msg.leadId) return { id: msg.leadId, existing: true };
  const lead = await createManualLead({ name: msg.name ?? 'Без имени', phone: msg.contact, source: msg.channel === 'instagram' ? 'instagram' : 'whatsapp' });
  if (!lead) return null;
  await db.inboxMessage.updateMany({ where: { contact: msg.contact, status: 'new' }, data: { status: 'linked', leadId: lead.id } });
  return { id: lead.id, existing: false };
}

export async function setCategory(id: string, category: Category) {
  await db.inboxMessage.update({ where: { id }, data: { category, confidence: 100 } });
}
