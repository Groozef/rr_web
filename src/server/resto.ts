import { db } from './db';

export type RestoItem = { id: string; name: string; price: number; unit: string };
export type RestoGroup = { id: string; name: string; items: RestoItem[] };
export type RestoMenuData = { kitchen: RestoGroup[]; bar: RestoGroup[] };

/** Меню рестобара из БД: кухня и бар, группы и позиции по порядку выгрузки. */
export async function getRestoMenu(): Promise<RestoMenuData> {
  const groups = await db.menuGroup.findMany({ orderBy: { sort: 'asc' }, include: { items: { orderBy: { sort: 'asc' } } } });
  const map = (section: string): RestoGroup[] =>
    groups.filter((g) => g.section === section).map((g) => ({
      id: g.id, name: g.name, items: g.items.map((i) => ({ id: i.id, name: i.name, price: i.price, unit: i.unit })),
    }));
  return { kitchen: map('kitchen'), bar: map('bar') };
}
