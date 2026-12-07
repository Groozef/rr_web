import { NextResponse } from 'next/server';
import { db } from '@/server/db';
import { bearerOk } from '@/server/secrets';
import { parseStaffAction, STAFF_ROLES } from '@/lib/staff';

export const dynamic = 'force-dynamic';

// Закрытый вход для Telegram-бота: сотрудники и их роли. Доступ: Authorization: Bearer <SITE_API_SECRET>.
// Владельцы живут в настройках бота (OWNER_TELEGRAM_ID) и здесь не хранятся: выдавать роли разрешено только им, это проверяет бот.
// Запрос доступа создаёт запись с ролью pending и active=false: пока владелец не подтвердил, доступа нет.
export async function POST(req: Request) {
  if (!bearerOk(req, 'SITE_API_SECRET')) return NextResponse.json({ error: 'Нет доступа' }, { status: 401 });
  const a = parseStaffAction(await req.json().catch(() => null));
  if ('error' in a) return NextResponse.json({ error: a.error }, { status: 400 });

  if (a.action === 'list') {
    const rows = await db.tgUser.findMany({ orderBy: { createdAt: 'desc' }, take: 200, select: { telegramId: true, name: true, role: true, active: true } });
    return NextResponse.json({ ok: true, staff: rows });
  }

  const found = await db.tgUser.findUnique({ where: { telegramId: a.telegramId } });
  if (a.action === 'get') {
    return NextResponse.json({ ok: true, found: !!found, name: found?.name, role: found?.role, active: !!found?.active });
  }
  if (a.action === 'request') {
    if (found) return NextResponse.json({ ok: true, created: false, role: found.role, active: found.active });
    await db.tgUser.create({ data: { telegramId: a.telegramId, name: a.name, role: 'pending', active: false } });
    return NextResponse.json({ ok: true, created: true, role: 'pending', active: false });
  }
  if (!found) return NextResponse.json({ error: 'Сотрудник не найден' }, { status: 404 });
  if (a.action === 'grant') {
    await db.tgUser.update({ where: { telegramId: a.telegramId }, data: { role: a.role, active: true } });
    console.log('[staff] grant', a.telegramId, a.role);
    return NextResponse.json({ ok: true, name: found.name, role: a.role, roleName: STAFF_ROLES[a.role] });
  }
  await db.tgUser.update({ where: { telegramId: a.telegramId }, data: { active: false } });
  console.log('[staff] revoke', a.telegramId);
  return NextResponse.json({ ok: true, name: found.name });
}
