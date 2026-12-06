import { timingSafeEqual } from 'node:crypto';

/** Проверка «Authorization: Bearer <секрет из переменной окружения>». Без заданной переменной доступ закрыт. */
export function bearerOk(req: Request, envName: string): boolean {
  const secret = process.env[envName];
  if (!secret || secret.length < 16) return false;
  const given = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  const a = Buffer.from(given), b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}
