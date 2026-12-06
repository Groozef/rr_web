import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { botEnabled, botNotify } from './bot';

beforeEach(() => { process.env.BOT_URL = 'https://bot.example.com/'; process.env.BOT_NOTIFY_SECRET = 'notify-secret-1234567890'; });
afterEach(() => { vi.unstubAllGlobals(); delete process.env.BOT_URL; delete process.env.BOT_NOTIFY_SECRET; });

describe('связь сайта с ботом', () => {
  it('без настроек ничего не отправляет и не падает', async () => {
    delete process.env.BOT_URL;
    const f = vi.fn(); vi.stubGlobal('fetch', f);
    expect(botEnabled()).toBe(false);
    expect(await botNotify({ type: 'info', text: 'x' })).toBe(false);
    expect(f).not.toHaveBeenCalled();
  });
  it('короткий секрет не принимается', () => {
    process.env.BOT_NOTIFY_SECRET = 'short';
    expect(botEnabled()).toBe(false);
  });
  it('отправляет событие на /api/notify с секретом в заголовке', async () => {
    const f = vi.fn(async () => new Response('{}', { status: 200 })); vi.stubGlobal('fetch', f);
    expect(await botNotify({ type: 'lead_new', lead: { name: 'Динара', phone: '+77015550188' } })).toBe(true);
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://bot.example.com/api/notify');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer notify-secret-1234567890');
    expect(JSON.parse(String(init.body)).lead.name).toBe('Динара');
  });
  it('ошибка бота или сети не бросает исключение', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 502 })));
    expect(await botNotify({ type: 'info', text: 'x' })).toBe(false);
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('network'); }));
    expect(await botNotify({ type: 'info', text: 'x' })).toBe(false);
  });
});
