// Границы с внешним миром. Сейчас — заглушки; реальные реализации подключим позже
// (и при необходимости вынесем в отдельные сервисы, интерфейсы уже готовы).

// ── CRM (AmoCRM) ─────────────────────────────────────────────────────────────
export type CrmLead = {
  id: string;
  name: string;
  phone: string;
  event: string;
  guests: number;
  date: string | null;
  summary: string;
  total: number;
  hall?: string;
  set?: string;
};

export interface CrmClient {
  createLead(lead: CrmLead): Promise<{ externalId: string | null }>;
  addNote(leadId: string, text: string): Promise<boolean>;
  setPrice(leadId: string, price: number): Promise<boolean>;
  /** Перевести сделку на этап (id этапа в воронке сайта). */
  setStage(leadId: string, statusId: number): Promise<boolean>;
}

class NoopCrm implements CrmClient {
  async createLead(lead: CrmLead) {
    console.log('[crm:noop] lead', lead.id);
    return { externalId: null };
  }
  async addNote() { return false; }
  async setPrice() { return false; }
  async setStage() { return false; }
}

// amoCRM подключается переменными AMO_DOMAIN и AMO_TOKEN (см. server/amocrm.ts); без них работает заглушка.
import { amoFromEnv } from './amocrm';
export const crm: CrmClient = amoFromEnv() ?? new NoopCrm();
/** Подключена ли настоящая CRM (без неё «не ушло в CRM» не повод для тревоги). */
export const crmEnabled = amoFromEnv() !== null;

// Онлайн-оплаты на сайте не будет: бронь подтверждает менеджер, аванс вносится по правилам ресторана.
