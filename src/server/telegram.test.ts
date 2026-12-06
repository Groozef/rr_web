import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { verifyInitData } from './telegram';

const TOKEN = '123456:TEST-bot-token';

/** Собирает подписанные данные так же, как это делает Telegram. */
function sign(fields: Record<string, string>, token = TOKEN) {
  const check = Object.entries(fields).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => `${k}=${v}`).join('\n');
  const secret = createHmac('sha256', 'WebAppData').update(token).digest();
  const hash = createHmac('sha256', secret).update(check).digest('hex');
  return new URLSearchParams({ ...fields, hash }).toString();
}

const now = Date.UTC(2026, 11, 7, 5, 0, 0);
const auth = String(Math.floor(now / 1000) - 60);
const user = JSON.stringify({ id: 4242, first_name: 'Айгерим', last_name: 'К.' });

describe('вход через Telegram', () => {
  it('верная подпись пускает и отдаёт id и имя', () => {
    const data = sign({ auth_date: auth, user, query_id: 'AAH' });
    expect(verifyInitData(data, TOKEN, 86400, now)).toEqual({ id: '4242', name: 'Айгерим К.' });
  });
  it('подделанные данные или чужой токен не проходят', () => {
    const data = sign({ auth_date: auth, user });
    expect(verifyInitData(data.replace('4242', '1'), TOKEN, 86400, now)).toBeNull();
    expect(verifyInitData(sign({ auth_date: auth, user }, 'other:token'), TOKEN, 86400, now)).toBeNull();
  });
  it('просроченные данные не проходят', () => {
    const old = sign({ auth_date: String(Math.floor(now / 1000) - 3 * 86400), user });
    expect(verifyInitData(old, TOKEN, 86400, now)).toBeNull();
  });
  it('пустое и мусор не ломают', () => {
    expect(verifyInitData('', TOKEN)).toBeNull();
    expect(verifyInitData('a=b', TOKEN)).toBeNull();
    expect(verifyInitData(sign({ auth_date: auth, user }), '')).toBeNull();
  });
});
