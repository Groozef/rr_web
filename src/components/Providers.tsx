'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { Catalog, Selection } from '@/lib/types';
import { clampGuests, defaultSelection } from '@/lib/pricing';

// ── Язык ─────────────────────────────────────────────────────────────────────
type Lang = 'ru' | 'kk';
const LangCtx = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: 'ru', setLang: () => {} });
export const useLang = () => useContext(LangCtx);

/** Переводимая строка: <T ru="..." kk="..." />. Без kk — показываем русский. */
export function T({ ru, kk }: { ru: string; kk?: string }) {
  const { lang } = useLang();
  return <>{lang === 'kk' && kk ? kk : ru}</>;
}

// ── Каталог ──────────────────────────────────────────────────────────────────
const CatalogCtx = createContext<Catalog | null>(null);
export const useCatalog = () => {
  const c = useContext(CatalogCtx);
  if (!c) throw new Error('CatalogProvider missing');
  return c;
};

// ── Расчёт (общий для конструктора и меню) ───────────────────────────────────
type CalcApi = {
  sel: Selection;
  update: (patch: Partial<Selection>) => void;
  toggleAddon: (id: string) => void;
  toggleDish: (id: string) => void;
  applyParams: (p: URLSearchParams) => void;
  shareUrl: () => string;
};
const CalcCtx = createContext<CalcApi | null>(null);
export const useCalc = () => {
  const c = useContext(CalcCtx);
  if (!c) throw new Error('CalcProvider missing');
  return c;
};

const STORE_KEY = 'rr_calc_v1';
const toggle = (arr: string[], id: string) => (arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]);

export function Providers({ catalog, children }: { catalog: Catalog; children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>('ru');
  const [sel, setSel] = useState<Selection>(() => defaultSelection(catalog));

  useEffect(() => {
    try {
      const l = localStorage.getItem('rr_lang');
      if (l === 'kk' || l === 'ru') setLangState(l);
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) setSel((cur) => ({ ...cur, ...sanitize(JSON.parse(raw), catalog) }));
    } catch {}
  }, [catalog]);

  useEffect(() => {
    document.documentElement.lang = lang === 'kk' ? 'kk' : 'ru';
  }, [lang]);

  useEffect(() => {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(sel)); } catch {}
  }, [sel]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try { localStorage.setItem('rr_lang', l); } catch {}
  }, []);

  const update = useCallback((patch: Partial<Selection>) => setSel((s) => ({ ...s, ...patch })), []);
  const toggleAddon = useCallback((id: string) => setSel((s) => ({ ...s, addons: toggle(s.addons, id) })), []);
  const toggleDish = useCallback((id: string) => setSel((s) => ({ ...s, dishes: toggle(s.dishes, id) })), []);

  const applyParams = useCallback(
    (p: URLSearchParams) => {
      const patch: Partial<Selection> = {};
      if (p.has('event')) patch.ev = p.get('event')!;
      if (p.has('set')) patch.set = p.get('set')!;
      if (p.has('guests')) patch.guests = Number(p.get('guests'));
      if (p.has('date')) patch.date = p.get('date')!;
      if (p.has('a')) patch.addons = p.get('a')!.split(',').filter(Boolean);
      if (p.has('d')) patch.dishes = p.get('d')!.split(',').filter(Boolean);
      if (Object.keys(patch).length) setSel((s) => ({ ...s, ...sanitize(patch, catalog) }));
    },
    [catalog],
  );

  const shareUrl = useCallback(() => {
    const p = new URLSearchParams({ event: sel.ev, set: sel.set, guests: String(sel.guests) });
    if (sel.date) p.set('date', sel.date);
    if (sel.addons.length) p.set('a', sel.addons.join(','));
    if (sel.dishes.length) p.set('d', sel.dishes.join(','));
    return `${location.origin}/constructor?${p}`;
  }, [sel]);

  const calcApi = useMemo(
    () => ({ sel, update, toggleAddon, toggleDish, applyParams, shareUrl }),
    [sel, update, toggleAddon, toggleDish, applyParams, shareUrl],
  );

  return (
    <LangCtx.Provider value={{ lang, setLang }}>
      <CatalogCtx.Provider value={catalog}>
        <CalcCtx.Provider value={calcApi}>{children}</CalcCtx.Provider>
      </CatalogCtx.Provider>
    </LangCtx.Provider>
  );
}

// Берём только то, что реально есть в каталоге (из URL / localStorage может прийти что угодно)
function sanitize(p: Partial<Selection>, cat: Catalog): Partial<Selection> {
  const out: Partial<Selection> = {};
  if (p.ev && cat.events.some((e) => e.id === p.ev)) out.ev = p.ev;
  if (p.set && cat.sets.some((s) => s.id === p.set)) out.set = p.set;
  if (typeof p.guests === 'number') out.guests = clampGuests(p.guests);
  if (typeof p.date === 'string' && (p.date === '' || /^\d{4}-\d{2}-\d{2}$/.test(p.date))) out.date = p.date;
  if (Array.isArray(p.addons)) out.addons = p.addons.filter((id) => cat.addons.some((a) => a.id === id));
  if (Array.isArray(p.dishes)) out.dishes = p.dishes.filter((id) => cat.dishes.some((d) => d.id === id));
  return out;
}
