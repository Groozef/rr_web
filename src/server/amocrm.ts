// amoCRM (API v4). Доступ по долгосрочному токену интеграции: AMO_DOMAIN (например royalrose.amocrm.ru) и AMO_TOKEN.
// Необязательно: AMO_PIPELINE_ID и AMO_STATUS_ID (в какую воронку и на какой этап класть новые сделки).
// Ошибки CRM никогда не должны ронять заявку: наружу идёт null, причина в лог.
import type { CrmClient, CrmLead } from './integrations';
import { dealFields, phoneKey } from '@/lib/amo-fields';

type Fetch = typeof fetch;
export type AmoConfig = { domain: string; token: string; pipelineId?: number; statusId?: number };

export class AmoCrm implements CrmClient {
  constructor(private cfg: AmoConfig, private f: Fetch = fetch) {}

  private async api(method: string, path: string, body?: unknown): Promise<{ ok: boolean; status: number; json: unknown }> {
    const url = `https://${this.cfg.domain.replace(/^https?:\/\//, '').replace(/\/$/, '')}/api/v4${path}`;
    const res = await this.f(url, {
      method,
      headers: { Authorization: `Bearer ${this.cfg.token}`, 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const json = res.status === 204 ? null : await res.json().catch(() => null);
    if (!res.ok) console.error('[amocrm]', method, path, res.status, JSON.stringify(json)?.slice(0, 300));
    return { ok: res.ok, status: res.status, json };
  }

  /** Контакт по телефону, чтобы не плодить дубли. */
  async findContactId(phone: string): Promise<number | null> {
    const r = await this.api('GET', `/contacts?query=${encodeURIComponent(phoneKey(phone))}&limit=1`);
    const c = (r.json as { _embedded?: { contacts?: { id: number }[] } } | null)?._embedded?.contacts?.[0];
    return r.ok && c ? c.id : null;
  }

  /** Сделка с контактом. Возвращает id сделки или null. */
  async createLead(l: CrmLead): Promise<{ externalId: string | null }> {
    try {
      const contactId = await this.findContactId(l.phone);
      const contact = contactId
        ? { id: contactId }
        : { first_name: l.name, custom_fields_values: [{ field_code: 'PHONE', values: [{ value: l.phone, enum_code: 'WORK' }] }] };
      const { custom_fields_values, tags } = dealFields({ event: l.event, guests: l.guests, hall: l.hall, set: l.set, date: l.date });
      const deal: Record<string, unknown> = {
        name: `${l.name}: ${l.event}, ${l.guests} гостей`,
        price: Math.round(l.total),
        custom_fields_values,
        _embedded: { contacts: [contact], ...(tags.length ? { tags } : {}) },
      };
      if (this.cfg.pipelineId) deal.pipeline_id = this.cfg.pipelineId;
      if (this.cfg.statusId) deal.status_id = this.cfg.statusId;
      const r = await this.api('POST', '/leads/complex', [deal]);
      const id = (r.json as { id?: number }[] | null)?.[0]?.id;
      if (!r.ok || !id) return { externalId: null };
      await this.addNote(String(id), l.summary);
      return { externalId: String(id) };
    } catch (e) {
      console.error('[amocrm] createLead failed', e instanceof Error ? e.message : e);
      return { externalId: null };
    }
  }

  /** Заметка в карточке сделки (событие: анкета заполнена, договор подписан). */
  async addNote(leadId: string, text: string): Promise<boolean> {
    try {
      const r = await this.api('POST', `/leads/${encodeURIComponent(leadId)}/notes`, [{ note_type: 'common', params: { text: text.slice(0, 4000) } }]);
      return r.ok;
    } catch { return false; }
  }

  /** Бюджет сделки (итоговая сумма из договора). */
  async setPrice(leadId: string, price: number): Promise<boolean> {
    try {
      const r = await this.api('PATCH', `/leads/${encodeURIComponent(leadId)}`, { price: Math.round(price) });
      return r.ok;
    } catch { return false; }
  }

  /** Этап сделки: этапы ставятся сами по событиям (договор, аванс, оплата в iiko). */
  async setStage(leadId: string, statusId: number): Promise<boolean> {
    try {
      const body: Record<string, number> = { status_id: statusId };
      if (this.cfg.pipelineId) body.pipeline_id = this.cfg.pipelineId;
      const r = await this.api('PATCH', `/leads/${encodeURIComponent(leadId)}`, body);
      return r.ok;
    } catch { return false; }
  }
}

/** Настройка из переменных окружения; null, если amoCRM не подключена. */
export function amoFromEnv(): AmoCrm | null {
  const domain = process.env.AMO_DOMAIN, token = process.env.AMO_TOKEN;
  if (!domain || !token) return null;
  const n = (v?: string) => (v && /^\d+$/.test(v) ? Number(v) : undefined);
  return new AmoCrm({ domain, token, pipelineId: n(process.env.AMO_PIPELINE_ID), statusId: n(process.env.AMO_STATUS_ID) });
}
