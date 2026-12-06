import { describe, expect, it, vi } from 'vitest';
import { AmoCrm } from './amocrm';

type Call = { url: string; method: string; body: unknown };
/** Имитация amoCRM: записывает запросы и отвечает заданными ответами по порядку. */
function fake(responses: { status?: number; json?: unknown }[]) {
  const calls: Call[] = [];
  const f = vi.fn(async (url: string, init?: RequestInit) => {
    calls.push({ url, method: init?.method ?? 'GET', body: init?.body ? JSON.parse(String(init.body)) : undefined });
    const r = responses.shift() ?? { status: 200, json: {} };
    return new Response(r.status === 204 ? null : JSON.stringify(r.json ?? {}), { status: r.status ?? 200 });
  });
  return { f: f as unknown as typeof fetch, calls };
}

const lead = { id: 'L1', name: 'Динара', phone: '+77015550188', event: 'Юбилей', guests: 120, date: null, summary: 'Меню VIP', total: 4200000 };
const cfg = { domain: 'royalrose.amocrm.ru', token: 'tok' };

describe('amoCRM', () => {
  it('новый клиент: ищет контакт, создаёт сделку с контактом и телефоном, добавляет заметку', async () => {
    const { f, calls } = fake([{ status: 204 }, { json: [{ id: 555 }] }, { json: {} }]);
    const r = await new AmoCrm({ ...cfg, pipelineId: 7, statusId: 9 }, f).createLead(lead);
    expect(r.externalId).toBe('555');
    expect(calls[0].url).toBe('https://royalrose.amocrm.ru/api/v4/contacts?query=77015550188&limit=1');
    const deal = (calls[1].body as Record<string, unknown>[])[0];
    expect(calls[1].url).toMatch(/\/leads\/complex$/);
    expect(deal.price).toBe(4200000);
    expect(deal.pipeline_id).toBe(7);
    expect(deal.status_id).toBe(9);
    expect(JSON.stringify(deal)).toContain('"field_code":"PHONE"');
    expect(calls[2].url).toMatch(/\/leads\/555\/notes$/);
  });
  it('клиент уже есть в CRM: сделка привязывается к существующему контакту, дубль не создаётся', async () => {
    const { f, calls } = fake([{ json: { _embedded: { contacts: [{ id: 42 }] } } }, { json: [{ id: 600 }] }, { json: {} }]);
    await new AmoCrm(cfg, f).createLead(lead);
    const deal = (calls[1].body as { _embedded: { contacts: { id?: number }[] } }[])[0];
    expect(deal._embedded.contacts[0]).toEqual({ id: 42 });
  });
  it('ошибка CRM не бросает исключение: заявка не пропадает', async () => {
    const { f } = fake([{ status: 204 }, { status: 401, json: { title: 'Unauthorized' } }]);
    expect(await new AmoCrm(cfg, f).createLead(lead)).toEqual({ externalId: null });
    const broken = (async () => { throw new Error('network'); }) as unknown as typeof fetch;
    expect(await new AmoCrm(cfg, broken).createLead(lead)).toEqual({ externalId: null });
  });
  it('бюджет сделки обновляется целым числом', async () => {
    const { f, calls } = fake([{ json: {} }]);
    expect(await new AmoCrm(cfg, f).setPrice('555', 4200000.4)).toBe(true);
    expect(calls[0].method).toBe('PATCH');
    expect(calls[0].body).toEqual({ price: 4200000 });
  });
});
