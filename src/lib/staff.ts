// Сотрудники в боте: роли и разбор запросов от бота. Чистые функции, чтобы выдача доступа не зависела от опечаток.
export const STAFF_ROLES = { director: 'Руководитель', manager: 'Менеджер', smm: 'SMM', works: 'Ремонт и уборка' } as const;
export type StaffRole = keyof typeof STAFF_ROLES;
export const isStaffRole = (v: unknown): v is StaffRole => typeof v === 'string' && v in STAFF_ROLES;

export type StaffAction =
  | { action: 'request'; telegramId: string; name: string }
  | { action: 'grant'; telegramId: string; role: StaffRole }
  | { action: 'revoke'; telegramId: string }
  | { action: 'get'; telegramId: string }
  | { action: 'list' };

const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '');

/** Разбор тела запроса от бота; error, если запрос негодный. */
export function parseStaffAction(body: unknown): StaffAction | { error: string } {
  if (!body || typeof body !== 'object') return { error: 'Пустой запрос' };
  const b = body as Record<string, unknown>;
  if (b.action === 'list') return { action: 'list' };
  const telegramId = typeof b.telegramId === 'string' || typeof b.telegramId === 'number' ? String(b.telegramId) : '';
  if (!/^\d{5,15}$/.test(telegramId)) return { error: 'Неверный Telegram ID' };
  if (b.action === 'get') return { action: 'get', telegramId };
  if (b.action === 'revoke') return { action: 'revoke', telegramId };
  if (b.action === 'grant') return isStaffRole(b.role) ? { action: 'grant', telegramId, role: b.role } : { error: 'Неизвестная роль' };
  if (b.action === 'request') {
    const name = clean(b.name, 80);
    return name ? { action: 'request', telegramId, name } : { error: 'Не указано имя' };
  }
  return { error: 'Неизвестное действие' };
}
