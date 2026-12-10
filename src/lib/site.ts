// Настройки сайта, которые менеджер меняет в админке: телефоны, соцсети, адрес, логотип.
// Значения по умолчанию берём из lib/contact.ts; то, что сохранено в БД, перекрывает их.
import { BUSINESS, LINKS } from './contact';

export const SITE_KEYS = [
  'whatsappPhone', 'reservePhone', 'decorPhone', 'email', 'address', 'hours', 'parking', 'rating', 'ratingCount',
  'instagram', 'instagramResto', 'gis', 'gisReviews', 'gisResto', 'logoUrl',
] as const;
export type SiteKey = (typeof SITE_KEYS)[number];
export type SiteSettings = Record<SiteKey, string>;

export const SITE_DEFAULTS: SiteSettings = {
  whatsappPhone: process.env.NEXT_PUBLIC_WA_PHONE || BUSINESS.whatsappPhone,
  reservePhone: BUSINESS.reservePhone,
  decorPhone: BUSINESS.decorPhone,
  email: '',
  address: BUSINESS.address,
  hours: BUSINESS.hours,
  parking: BUSINESS.parking,
  rating: BUSINESS.rating,
  ratingCount: BUSINESS.ratingCount,
  instagram: LINKS.instagram,
  instagramResto: LINKS.instagramResto,
  gis: LINKS.gis,
  gisReviews: LINKS.gisReviews,
  gisResto: LINKS.gisResto,
  logoUrl: '',
};

const PHONE_KEYS: SiteKey[] = ['whatsappPhone', 'reservePhone', 'decorPhone'];
const URL_KEYS: SiteKey[] = ['instagram', 'instagramResto', 'gis', 'gisReviews', 'gisResto'];

/** Слияние сохранённых значений с умолчаниями. Пустое значение в БД не затирает умолчание, кроме логотипа. */
export function mergeSettings(rows: { key: string; value: string }[]): SiteSettings {
  const out = { ...SITE_DEFAULTS };
  for (const r of rows) {
    if (!(SITE_KEYS as readonly string[]).includes(r.key)) continue;
    const k = r.key as SiteKey;
    if (r.value !== '' || k === 'logoUrl' || k === 'email') out[k] = r.value;
  }
  return out;
}

/** Цифры номера для wa.me и tel: (международный формат без «+»). */
export const phoneDigits = (p: string) => p.replace(/\D/g, '');

/** Маска казахстанского номера: +7 777 123 45 67. Принимает 8…, 7…, +7… и вставку с пробелами. Пустая строка остаётся пустой. */
export function formatKzPhone(input: string): string {
  let d = input.replace(/[^0-9]/g, '');
  if (d === '') return '';
  if (d[0] === '8' || d[0] === '7') d = d.slice(1);
  d = d.slice(0, 10);
  const p = [d.slice(0, 3), d.slice(3, 6), d.slice(6, 8), d.slice(8, 10)].filter(Boolean);
  return '+7' + (p.length ? ' ' + p.join(' ') : '');
}

/** Ссылка на WhatsApp с заготовленным текстом. Если номер не задан, ссылка ведёт на общий wa.me. */
export function waLinkFor(phone: string, text?: string): string {
  const d = phoneDigits(phone);
  const base = d ? `https://wa.me/${d}` : 'https://wa.me/';
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max) : null);

/** Разбор правки из админки. Возвращает проверенные пары или текст ошибки для менеджера. */
export function parseSiteEdit(body: unknown): { values: Partial<SiteSettings> } | { error: string } {
  if (!body || typeof body !== 'object') return { error: 'Пустой запрос' };
  const values: Partial<SiteSettings> = {};
  for (const [k, raw] of Object.entries(body as Record<string, unknown>)) {
    if (!(SITE_KEYS as readonly string[]).includes(k)) continue;
    const key = k as SiteKey;
    const v = clean(raw, key === 'logoUrl' ? 200 : 300);
    if (v === null) return { error: `Поле «${key}»: нужен текст` };
    if (PHONE_KEYS.includes(key)) {
      const d = phoneDigits(v);
      if (d.length < 10 || d.length > 15) return { error: 'Телефон: от 10 до 15 цифр, например +7 777 123 45 67' };
      values[key] = v;
    } else if (URL_KEYS.includes(key)) {
      if (v === '') { values[key] = ''; continue; }
      let u: URL;
      try { u = new URL(v); } catch { return { error: 'Ссылка должна начинаться с https://' }; }
      if (u.protocol !== 'https:') return { error: 'Ссылка должна начинаться с https://' };
      values[key] = u.toString();
    } else if (key === 'email') {
      if (v !== '' && !/^[^ @]+@[^ @]+[.][^ @]+$/.test(v)) return { error: 'E-mail: укажите адрес вида name@domain.kz' };
      values[key] = v;
    } else if (key === 'logoUrl') {
      if (v !== '' && !/^\/api\/img\/[A-Za-z0-9_-]{10,40}$/.test(v)) return { error: 'Логотип: загрузите файл через кнопку' };
      values[key] = v;
    } else {
      if (v === '' && key !== 'parking') return { error: `Поле «${key}» не может быть пустым` };
      values[key] = v;
    }
  }
  if (Object.keys(values).length === 0) return { error: 'Нечего сохранять' };
  return { values };
}
