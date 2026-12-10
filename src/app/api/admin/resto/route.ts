import { NextResponse } from 'next/server';
import { randomBytes } from 'node:crypto';
import { db } from '@/server/db';
import { requireAdmin } from '@/server/admin';
import { logAdmin } from '@/server/adminlog';

export const dynamic = 'force-dynamic';

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
const newId = (p: string) => `${p}-${randomBytes(4).toString('hex')}`;
const txt = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max) : '');

/** Меню лаундж-бара (кухня и бар): группы и позиции. Позиции не связаны с заявками, поэтому удаляются сразу. */
export async function POST(req: Request) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const b = (await req.json().catch(() => null)) as { kind?: string; action?: string; id?: string; data?: Record<string, unknown> } | null;
  if (!b || typeof b.kind !== 'string' || typeof b.action !== 'string') return bad('Пустой запрос');
  const id = typeof b.id === 'string' ? b.id.slice(0, 60) : '';
  const d = b.data ?? {};

  if (b.kind === 'group') {
    if (b.action === 'create') {
      const section = d.section === 'bar' ? 'bar' : d.section === 'kitchen' ? 'kitchen' : '';
      const name = txt(d.name, 80);
      if (!section || !name) return bad('Укажите раздел (кухня или бар) и название');
      const sort = (await db.menuGroup.count({ where: { section } })) + 1;
      const nid = newId(section);
      await db.menuGroup.create({ data: { id: nid, section, name, sort } });
      await logAdmin('Группа меню бара добавлена', nid, name);
      return NextResponse.json({ ok: true, id: nid });
    }
    const row = id ? await db.menuGroup.findUnique({ where: { id } }) : null;
    if (!row) return bad('Не найдено', 404);
    if (b.action === 'update') {
      const name = txt(d.name, 80);
      if (!name) return bad('Нужно название');
      await db.menuGroup.update({ where: { id }, data: { name } });
      await logAdmin('Группа меню бара изменена', id, name);
      return NextResponse.json({ ok: true });
    }
    if (b.action === 'delete') {
      const n = await db.menuItem.count({ where: { groupId: id } });
      if (n > 0) return bad(`В группе ${n} поз. Сначала удалите или перенесите их.`, 409);
      await db.menuGroup.delete({ where: { id } });
      await logAdmin('Группа меню бара удалена', id, row.name);
      return NextResponse.json({ ok: true });
    }
  }

  if (b.kind === 'item') {
    const parse = (): { error: string } | { name: string; price: number; unit: string; groupId: string } => {
      const name = txt(d.name, 120);
      const price = Number(d.price);
      const unit = txt(d.unit, 20) || 'порц';
      const groupId = txt(d.groupId, 60);
      if (!name) return { error: 'Нужно название' };
      if (!Number.isInteger(price) || price < 0 || price > 10_000_000) return { error: 'Цена: целое число от 0' };
      return { name, price, unit, groupId };
    };
    if (b.action === 'create' || b.action === 'update') {
      const p = parse();
      if ('error' in p) return bad(p.error);
      if (!(await db.menuGroup.findUnique({ where: { id: p.groupId } }))) return bad('Группа не найдена');
      if (b.action === 'create') {
        const sort = (await db.menuItem.count({ where: { groupId: p.groupId } })) + 1;
        const nid = newId('mi');
        await db.menuItem.create({ data: { id: nid, ...p, sort } });
        await logAdmin('Позиция бара добавлена', nid, p.name);
        return NextResponse.json({ ok: true, id: nid });
      }
      if (!id || !(await db.menuItem.findUnique({ where: { id } }))) return bad('Не найдено', 404);
      await db.menuItem.update({ where: { id }, data: p });
      await logAdmin('Позиция бара изменена', id, p.name);
      return NextResponse.json({ ok: true });
    }
    if (b.action === 'delete') {
      const row = id ? await db.menuItem.findUnique({ where: { id } }) : null;
      if (!row) return bad('Не найдено', 404);
      await db.menuItem.delete({ where: { id } });
      await logAdmin('Позиция бара удалена', id, row.name);
      return NextResponse.json({ ok: true });
    }
  }
  return bad('Неизвестное действие');
}
