// Телефон: страна по умолчанию Казахстан (+7), маска набора и сборка значения для сервера.
export type Country = { id: string; flag: string; name: string; nameEn: string; code: string; /** сколько цифр после кода */ len: number; groups: number[] };

export const COUNTRIES: Country[] = [
  { id: 'kz', flag: '🇰🇿', name: 'Казахстан', nameEn: 'Kazakhstan', code: '7', len: 10, groups: [3, 3, 2, 2] },
  { id: 'ru', flag: '🇷🇺', name: 'Россия', nameEn: 'Russia', code: '7', len: 10, groups: [3, 3, 2, 2] },
  { id: 'uz', flag: '🇺🇿', name: 'Узбекистан', nameEn: 'Uzbekistan', code: '998', len: 9, groups: [2, 3, 2, 2] },
  { id: 'kg', flag: '🇰🇬', name: 'Кыргызстан', nameEn: 'Kyrgyzstan', code: '996', len: 9, groups: [3, 3, 3] },
  { id: 'tj', flag: '🇹🇯', name: 'Таджикистан', nameEn: 'Tajikistan', code: '992', len: 9, groups: [2, 3, 2, 2] },
  { id: 'tm', flag: '🇹🇲', name: 'Туркменистан', nameEn: 'Turkmenistan', code: '993', len: 8, groups: [2, 3, 3] },
  { id: 'az', flag: '🇦🇿', name: 'Азербайджан', nameEn: 'Azerbaijan', code: '994', len: 9, groups: [2, 3, 2, 2] },
  { id: 'by', flag: '🇧🇾', name: 'Беларусь', nameEn: 'Belarus', code: '375', len: 9, groups: [2, 3, 2, 2] },
  { id: 'ua', flag: '🇺🇦', name: 'Украина', nameEn: 'Ukraine', code: '380', len: 9, groups: [2, 3, 2, 2] },
  { id: 'tr', flag: '🇹🇷', name: 'Турция', nameEn: 'Turkey', code: '90', len: 10, groups: [3, 3, 2, 2] },
  { id: 'ae', flag: '🇦🇪', name: 'ОАЭ', nameEn: 'UAE', code: '971', len: 9, groups: [2, 3, 4] },
  { id: 'cn', flag: '🇨🇳', name: 'Китай', nameEn: 'China', code: '86', len: 11, groups: [3, 4, 4] },
  { id: 'de', flag: '🇩🇪', name: 'Германия', nameEn: 'Germany', code: '49', len: 11, groups: [4, 7] },
  { id: 'gb', flag: '🇬🇧', name: 'Великобритания', nameEn: 'United Kingdom', code: '44', len: 10, groups: [4, 6] },
  { id: 'us', flag: '🇺🇸', name: 'США / Канада', nameEn: 'USA / Canada', code: '1', len: 10, groups: [3, 3, 4] },
  { id: 'kr', flag: '🇰🇷', name: 'Корея', nameEn: 'South Korea', code: '82', len: 10, groups: [2, 4, 4] },
];

export const countryById = (id: string) => COUNTRIES.find((c) => c.id === id) ?? COUNTRIES[0];

/** Только цифры локальной части: «+7», ведущая 8 и повторно набранный код страны отбрасываются. Номера Казахстана начинаются на 7, поэтому одиночная 7 — это начало номера. */
export function localDigits(country: Country, raw: string): string {
  const trimmed = raw.trim();
  let d = trimmed.replace(/\D/g, '');
  if (trimmed.startsWith('+' + country.code)) d = d.slice(country.code.length); // вставили «+7…» целиком
  else if (country.code === '7') {
    if (d.startsWith('8')) d = d.slice(1); // 8 — междугородний префикс
    else if (d.length === 11 && d.startsWith('7')) d = d.slice(1); // 7778… (с кодом страны)
  } else if (d.startsWith(country.code) && d.length > country.len) d = d.slice(country.code.length);
  return d.slice(0, country.len);
}

/** «7771234567» → «777 123 45 67» по группам страны. */
export function formatLocal(country: Country, digits: string): string {
  const out: string[] = [];
  let i = 0;
  for (const g of country.groups) {
    if (i >= digits.length) break;
    out.push(digits.slice(i, i + g));
    i += g;
  }
  return out.join(' ');
}

/** Значение для отправки: «+77771234567». Пусто, если ничего не введено. */
export const buildPhone = (country: Country, digits: string) => (digits ? `+${country.code}${digits}` : '');

/** Номер введён полностью. */
export const isComplete = (country: Country, digits: string) => digits.length === country.len;

/** Способы связи на номере (то, что менеджеру нужно знать, чтобы написать удобным способом). */
export const VIA = ['whatsapp', 'telegram', 'viber', 'call'] as const;
export type Via = (typeof VIA)[number];
export const cleanVia = (v: unknown): string =>
  (Array.isArray(v) ? v : typeof v === 'string' ? v.split(',') : []).filter((x): x is Via => VIA.includes(x as Via)).filter((x, i, a) => a.indexOf(x) === i).join(',');
