import { beforeAll, describe, expect, it } from 'vitest';

beforeAll(() => { process.env.ADMIN_PASSWORD = 'test-password-123'; });

describe('сессия админки', () => {
  it('имя сотрудника попадает в сессию и читается обратно', async () => {
    const { makeSession, readSession } = await import('./admin');
    expect(readSession(makeSession('Айгерим (менеджер)'))).toEqual({ actor: 'Айгерим (менеджер)' });
    expect(readSession(makeSession())).toEqual({ actor: 'Пароль' });
  });

  it('подделанное имя или подпись отвергаются', async () => {
    const { makeSession, readSession } = await import('./admin');
    const [ts, who, sig] = makeSession('Менеджер').split('.');
    const forged = Buffer.from('Владелец').toString('base64url');
    expect(readSession(`${ts}.${forged}.${sig}`)).toBeNull();
    expect(readSession(`${ts}.${who}.${sig.slice(1)}x`)).toBeNull();
    expect(readSession('мусор')).toBeNull();
    expect(readSession(undefined)).toBeNull();
  });

  it('старые сессии (время.подпись) продолжают работать, просроченные нет', async () => {
    const { readSession, makeSession } = await import('./admin');
    const { createHash, createHmac } = await import('node:crypto');
    const key = createHash('sha256').update('rr-admin|' + 'test-password-123').digest();
    const old = (ts: string) => `${ts}.${createHmac('sha256', key).update('admin|' + ts).digest('base64url')}`;
    expect(readSession(old(String(Date.now())))).toEqual({ actor: 'Пароль' });
    expect(readSession(old(String(Date.now() - 9 * 3600_000)))).toBeNull();
    expect(makeSession('x').split('.').length).toBe(3);
  });
});
