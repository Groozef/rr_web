'use client';

// Базовые контексты (язык, каталог). Вынесены отдельно, чтобы модули могли их импортировать без циклов.
import { createContext, useCallback, useContext } from 'react';
import type { Catalog } from '@/lib/types';
import { DATA, DICT, fill } from '@/lib/i18n';
import { SITE_DEFAULTS, waLinkFor, type SiteSettings } from '@/lib/site';

export type Lang = 'ru' | 'kk' | 'en';
export const LANGS: { id: Lang; label: string }[] = [{ id: 'ru', label: 'RU' }, { id: 'kk', label: 'ҚАЗ' }, { id: 'en', label: 'EN' }];
export const LangCtx = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: 'ru', setLang: () => {} });
export const useLang = () => useContext(LangCtx);

/** Выбор перевода: явный пропс, затем словарь (lib/i18n.ts), иначе русский. */
const pick = (lang: Lang, ru: string, kk?: string, en?: string) =>
  lang === 'kk' ? (kk ?? DICT[ru]?.kk ?? ru) : lang === 'en' ? (en ?? DICT[ru]?.en ?? DATA[ru] ?? ru) : ru;

/** Переводимая строка: <T ru="..." kk="..." en="..." />. Без пропса берётся словарь, иначе русский. */
export function T({ ru, kk, en }: { ru: string; kk?: string; en?: string }) {
  const { lang } = useLang();
  return <>{pick(lang, ru, kk, en)}</>;
}

/** Перевод строки в коде: tr('Ключ {n}', { n: 5 }). */
export function useTr() {
  const { lang } = useLang();
  return useCallback((ru: string, vars?: Record<string, string | number>) => fill(pick(lang, ru), vars), [lang]);
}

/** Перевод данных из БД (состав меню, названия залов и допов): по словарю, иначе как есть. */
export function useData() {
  const { lang } = useLang();
  return useCallback(
    (s: string) => {
      if (lang !== 'en') return s;
      const m = /^(\d+)[–-](\d+) гостей$/.exec(s);
      if (m) return `${m[1]}–${m[2]} guests`;
      return DATA[s] ?? DICT[s]?.en ?? s;
    },
    [lang],
  );
}

/** Название мероприятия: казахское для kk, английское по словарю для en. */
export function useEventName() {
  const { lang } = useLang();
  return useCallback((e: { name: string; nameKk: string }) => (lang === 'kk' ? e.nameKk : lang === 'en' ? (DICT[e.name]?.en ?? e.name) : e.name), [lang]);
}

export const CatalogCtx = createContext<Catalog | null>(null);
export const useCatalog = () => {
  const c = useContext(CatalogCtx);
  if (!c) throw new Error('CatalogProvider missing');
  return c;
};

/** Телефоны, ссылки, адрес и логотип из админки (lib/site.ts). wa(text) собирает ссылку на WhatsApp. */
export const SiteCtx = createContext<SiteSettings>(SITE_DEFAULTS);
export function useSite() {
  const s = useContext(SiteCtx);
  return { ...s, wa: (text?: string) => waLinkFor(s.whatsappPhone, text) };
}

/** Кто вошёл как администратор (null, если никто). Нужен для кнопок «Изменить» на сайте. */
export const AdminCtx = createContext<{ actor: string } | null>(null);
export const useAdmin = () => useContext(AdminCtx);
