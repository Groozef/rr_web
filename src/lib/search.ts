// Поиск для бота: имя, фамилия, телефон (любой формат), ИИН, дата, зал. Все слова запроса должны найтись (И).
// Чистые функции без базы: легко проверить тестом.

const fold = (s: string) => s.toLowerCase().replace(/ё/g, 'е');
const digitsOf = (s: string) => s.replace(/\D/g, '');

/** «20.06.2027» → «2027-06-20»; иначе null. */
export function dateToken(t: string): string | null {
  const m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(t);
  return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : null;
}

export type SearchDoc = { text: string[]; phones: string[]; ids: string[]; dates: string[] };

export function matchesQuery(doc: SearchDoc, query: string): boolean {
  const tokens = fold(query).split(/\s+/).filter(Boolean);
  if (!tokens.length) return true;
  const text = doc.text.map(fold);
  return tokens.every((t) => {
    const iso = dateToken(t);
    if (iso) return doc.dates.includes(iso);
    if (/^[\d+\-()]+$/.test(t)) {
      const d = digitsOf(t);
      if (d.length < 3) return t.startsWith('+'); // «+7» из «+7 (701) 555» не мешает остальным словам
      return doc.phones.some((p) => digitsOf(p).includes(d.length > 10 ? d.slice(-10) : d)) || doc.ids.some((i) => digitsOf(i).includes(d)) || doc.dates.some((x) => x.replace(/-/g, '').includes(d));
    }
    return text.some((x) => x.includes(t)) || doc.dates.some((x) => x.includes(t));
  });
}

/** Телефон для показа в боте: только последние четыре цифры. */
export function maskPhone(phone: string): string {
  const d = digitsOf(phone);
  return d.length >= 4 ? `…${d.slice(-4)}` : '';
}
