// Связь с Telegram-ботом (отдельный сервис rr_telegram_app). Сайт сам Telegram не знает: он только отправляет боту события.
// Адрес и секрет задаются переменными BOT_URL и BOT_NOTIFY_SECRET. Пока их нет, уведомления тихо пропускаются.
export const botEnabled = () => !!process.env.BOT_URL && (process.env.BOT_NOTIFY_SECRET ?? '').length >= 16;
export const siteUrl = () => (process.env.SITE_URL ?? 'https://rr-web-gamma.vercel.app').replace(/\/$/, '');

/** Отправка события боту. Никогда не бросает исключение и не ждёт дольше 2,5 с: уведомление не должно ломать заявку. */
export async function botNotify(body: Record<string, unknown>): Promise<boolean> {
  if (!botEnabled()) return false;
  try {
    const res = await fetch(`${process.env.BOT_URL!.replace(/\/$/, '')}/api/notify`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.BOT_NOTIFY_SECRET}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) console.error('[bot] notify', res.status);
    return res.ok;
  } catch (e) {
    console.error('[bot] notify failed', e instanceof Error ? e.message : e);
    return false;
  }
}
