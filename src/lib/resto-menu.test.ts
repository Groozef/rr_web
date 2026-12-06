import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

type File = { section: string; groups: { name: string; items: [string, number, string][] }[] }[];
const data = JSON.parse(readFileSync('prisma/resto-menu.json', 'utf8')) as File;

describe('меню рестобара (prisma/resto-menu.json)', () => {
  it('две секции: кухня и бар, в каждой есть группы и позиции', () => {
    expect(data.map((s) => s.section)).toEqual(['kitchen', 'bar']);
    for (const s of data) expect(s.groups.length).toBeGreaterThan(5);
  });
  it('у каждой позиции есть название, целая положительная цена и единица порц/шт', () => {
    for (const s of data) for (const g of s.groups) for (const [name, price, unit] of g.items) {
      expect(name.trim().length).toBeGreaterThan(1);
      expect(Number.isInteger(price) && price > 0).toBe(true);
      expect(['порц', 'шт']).toContain(unit);
    }
  });
  it('служебных пометок и закрытых групп нет (кальяны, склад, себестоимость)', () => {
    const text = JSON.stringify(data);
    expect(text).not.toMatch(/кальян|себестоим|артикул|т\/х|\bРБ\b|\*/i);
  });
});
