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
};

export interface CrmClient {
  createLead(lead: CrmLead): Promise<{ externalId: string | null }>;
}

class NoopCrm implements CrmClient {
  async createLead(lead: CrmLead) {
    console.log('[crm:noop] lead', lead.id);
    return { externalId: null };
  }
}

// TODO(AmoCRM): когда будет доступ — класс AmoCrm implements CrmClient (POST /api/v4/leads/complex)
export const crm: CrmClient = new NoopCrm();

// ── Платежи ──────────────────────────────────────────────────────────────────
export type PaymentMethodId = 'visa' | 'mastercard' | 'kaspi' | 'halyk' | 'bcc';

export interface PaymentProvider {
  createPayment(input: {
    leadId: string;
    amount: number;
    method: PaymentMethodId;
    returnUrl: string;
  }): Promise<{ paymentUrl: string; externalId: string }>;
  // + webhook-обработчик подтверждения оплаты
}

// TODO(payments): подключить эквайринг (карты Visa/Mastercard, Kaspi Pay, Halyk, БЦК)
export const payments: PaymentProvider | null = null;
