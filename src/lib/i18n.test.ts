import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { DATA, DICT, fill } from './i18n';

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.tsx') ? [p] : [];
  });

// Админка и страницы одноразовых ссылок/договора пока только на русском, это сознательно
const SKIP = ['/admin/', '\\admin\\', '/linkview/', '\\linkview\\', '/s/[token]', '\\s\\[token]', '/v/[id]', '\\v\\[id]'];

describe('английский язык', () => {
  it('у каждой строки <T ru="…"> есть английский перевод (пропс en или словарь)', () => {
    const missing: string[] = [];
    for (const file of walk('src').filter((f) => !SKIP.some((s) => f.includes(s)))) {
      const src = readFileSync(file, 'utf8');
      for (const m of src.matchAll(/<T\s+([^>]*?)\/>/g)) {
        const attrs = m[1];
        const ru = /ru="([^"]+)"/.exec(attrs)?.[1];
        if (!ru) continue; // динамические строки проверяем отдельно
        const hasEn = /\ben=/.test(attrs) || !!DICT[ru]?.en || !!DATA[ru];
        if (!hasEn) missing.push(`${file}: ${ru}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('данные меню из seed переведены целиком', () => {
    const seed = readFileSync('prisma/seed.ts', 'utf8');
    const strings = [...seed.matchAll(/title: '([^']+)'|lines: \[([^\]]+)\]|description:\s*'([^']+)'/g)]
      .flatMap((m) => (m[2] ? [...m[2].matchAll(/'([^']+)'/g)].map((x) => x[1]) : [m[1] ?? m[3]]))
      .filter(Boolean);
    const missing = [...new Set(strings)].filter((s) => !DATA[s] && !DICT[s]?.en);
    expect(missing).toEqual([]);
  });

  it('fill подставляет переменные', () => {
    expect(fill('{n} tables · {size} guests', { n: 30, size: 12 })).toBe('30 tables · 12 guests');
  });
});
