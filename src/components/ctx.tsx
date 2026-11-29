'use client';

// Базовые контексты (язык, каталог). Вынесены отдельно, чтобы модули могли их импортировать без циклов.
import { createContext, useContext } from 'react';
import type { Catalog } from '@/lib/types';

export type Lang = 'ru' | 'kk';
export const LangCtx = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: 'ru', setLang: () => {} });
export const useLang = () => useContext(LangCtx);

/** Переводимая строка: <T ru="..." kk="..." />. Без kk — показываем русский. */
export function T({ ru, kk }: { ru: string; kk?: string }) {
  const { lang } = useLang();
  return <>{lang === 'kk' && kk ? kk : ru}</>;
}

export const CatalogCtx = createContext<Catalog | null>(null);
export const useCatalog = () => {
  const c = useContext(CatalogCtx);
  if (!c) throw new Error('CatalogProvider missing');
  return c;
};
