// Поиск для бота и админки: имя, фамилия, телефон (любой формат), ИИН, дата, зал, вид мероприятия.
// Все слова запроса должны найтись (И). Чистые функции без базы: легко проверить тестом.
//
// «Умный» поиск: менеджеры пишут казахские слова русскими буквами («уйлену» вместо «Үйлену»), латиницей
// («Uilenu», «Kyz uzatu»), без ү, ұ, қ и с опечатками. Всё приводим к одному виду и допускаем
// одну-две опечатки в длинных словах.

const KK: Record<string, string> = { ә: 'а', ғ: 'г', қ: 'к', ң: 'н', ө: 'о', ұ: 'у', ү: 'у', һ: 'х', і: 'и', ё: 'е', й: 'и', ы: 'и', э: 'е' };
const LAT_DIGRAPH: [string, string][] = [['sh', 'ш'], ['ch', 'ч'], ['zh', 'ж'], ['kh', 'х'], ['ts', 'ц'], ['ya', 'я'], ['yu', 'ю'], ['yo', 'е'], ['ye', 'е']];
const LAT: Record<string, string> = {
  a: 'а', b: 'б', c: 'к', d: 'д', e: 'е', f: 'ф', g: 'г', h: 'х', i: 'и', j: 'ж', k: 'к', l: 'л', m: 'м',
  n: 'н', o: 'о', p: 'п', q: 'к', r: 'р', s: 'с', t: 'т', u: 'у', v: 'в', w: 'в', x: 'х', y: 'и', z: 'з',
};

/** Приведение к виду для сравнения: регистр, казахские буквы, латиница, лишние знаки, двойные буквы. */
export function canon(input: string): string {
  let t = input.toLowerCase();
  for (const [from, to] of LAT_DIGRAPH) t = t.split(from).join(to);
  let out = '';
  for (const ch of t) {
    if (LAT[ch]) out += LAT[ch];
    else if (KK[ch]) out += KK[ch];
    else if (ch === 'ь' || ch === 'ъ' || ch === "'" || ch === '’' || ch === '`') continue;
    else if (/[\p{L}\p{N}]/u.test(ch)) out += ch;
    else out += ' ';
  }
  return out.replace(/(\p{L})\1+/gu, '$1').replace(/\s+/g, ' ').trim();
}

const digitsOf = (s: string) => s.replace(/\D/g, '');

function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}

/** Слово запроса (уже приведённое) есть в тексте: вхождение или 1–2 опечатки в длинном слове, в том числе в начале слова. */
export function wordLike(q: string, haystack: string): boolean {
  if (!q) return true;
  if (haystack.includes(q)) return true;
  if (q.length < 4) return false;
  const max = q.length >= 9 ? 2 : 1;
  return haystack.split(' ').some((w) => editDistance(q, w, max) <= max || (w.length > q.length && editDistance(q, w.slice(0, q.length), max) <= max));
}

/** Для простых списков: все слова запроса находятся в строке с учётом казахского написания и опечаток. */
export function looseMatch(haystack: string, query: string): boolean {
  const h = canon(haystack);
  return query.split(/\s+/).map(canon).filter(Boolean).every((t) => wordLike(t, h));
}

/** «20.06.2027» → «2027-06-20»; иначе null. */
export function dateToken(t: string): string | null {
  const m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(t);
  return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : null;
}

export type SearchDoc = { text: string[]; phones: string[]; ids: string[]; dates: string[] };

export function matchesQuery(doc: SearchDoc, query: string): boolean {
  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!tokens.length) return true;
  const text = doc.text.map(canon);
  return tokens.every((t) => {
    const iso = dateToken(t);
    if (iso) return doc.dates.includes(iso);
    if (/^[\d+\-()]+$/.test(t)) {
      const d = digitsOf(t);
      if (d.length < 3) return t.startsWith('+'); // «+7» из «+7 (701) 555» не мешает остальным словам
      return doc.phones.some((p) => digitsOf(p).includes(d.length > 10 ? d.slice(-10) : d)) || doc.ids.some((i) => digitsOf(i).includes(d)) || doc.dates.some((x) => x.replace(/-/g, '').includes(d));
    }
    if (doc.dates.some((x) => x.includes(t))) return true;
    const c = canon(t);
    return c === '' || text.some((x) => wordLike(c, x));
  });
}

/** Телефон для показа в боте: только последние четыре цифры. */
export function maskPhone(phone: string): string {
  const d = digitsOf(phone);
  return d.length >= 4 ? `…${d.slice(-4)}` : '';
}
