import type { Selection } from '@/lib/types';

/** Одноразовая ссылка на выбор (час). Сам выбор в адрес не попадает, ссылку «забирает» первый, кто её откроет. */
export async function createShareLink(selection: Selection): Promise<{ url: string; ttlMinutes: number }> {
  const res = await fetch('/api/share', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ selection }) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? 'Не удалось создать ссылку');
  return data;
}
