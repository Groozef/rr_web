'use client';

// Единое состояние «Ваш банкет» на весь сайт: корзина + состояние панели.
// Синхронизация: localStorage (между визитами) и URL (ссылка для пары). Итог считает lib/pricing.calc.
import { createContext, Suspense, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { useCatalog } from '@/components/ctx';
import { calc, defaultSelection } from '@/lib/pricing';
import type { Selection } from '@/lib/types';
import { fromParams, hasCartParams, sanitize, toQuery } from './serialize';
import { track } from './track';

const CART_KEY = 'rr_cart_v2';
const PANEL_KEY = 'rr_panel_v1';

type CartApi = {
  sel: Selection;
  result: ReturnType<typeof calc>;
  update: (patch: Partial<Selection>) => void;
  toggleAddon: (id: string) => void;
  toggleDish: (id: string) => void;
  remove: (kind: 'addon' | 'dish', id: string) => void;
  applyParams: (p: URLSearchParams) => void;
  shareUrl: (path?: string) => string;
  // панель
  panelOpen: boolean; // фактически открыта (в режиме презентации всегда)
  openPanel: () => void;
  closePanel: () => void;
  sheet: boolean; // шторка на телефоне
  setSheet: (v: boolean) => void;
  present: boolean;
  togglePresent: () => void;
  hydrated: boolean;
};

const CartCtx = createContext<CartApi | null>(null);
export const useCart = () => {
  const c = useContext(CartCtx);
  if (!c) throw new Error('CartProvider missing');
  return c;
};

const toggle = (arr: string[], id: string) => (arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const cat = useCatalog();
  const pathname = usePathname();
  const [sel, setSel] = useState<Selection>(() => defaultSelection(cat));
  const [open, setOpen] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [present, setPresent] = useState(false);
  const [dirty, setDirty] = useState(false); // пользователь что-то менял — тогда отражаем корзину в URL
  const [hydrated, setHydrated] = useState(false);
  const userCollapsed = useRef(false);

  const savePanelPref = () => { try { localStorage.setItem(PANEL_KEY, JSON.stringify({ userCollapsed: userCollapsed.current })); } catch {} };
  // Первый выбор раскрывает панель, но только если пользователь не сворачивал её вручную
  const autoOpen = useCallback(() => { if (!userCollapsed.current) setOpen(true); }, []);

  // Подхват сохранённого состояния и параметров ссылки (только на клиенте)
  useEffect(() => {
    try {
      const pref = JSON.parse(localStorage.getItem(PANEL_KEY) ?? 'null');
      userCollapsed.current = !!pref?.userCollapsed;
      const raw = localStorage.getItem(CART_KEY);
      if (raw) {
        // корзина с прошлого визита: показываем её и в адресной строке, чтобы ссылкой можно было поделиться
        setSel((cur) => ({ ...cur, ...sanitize(JSON.parse(raw), cat) }));
        setDirty(true);
        autoOpen(); // вернулись с собранной корзиной: показываем панель (если её не сворачивали вручную)
      }
    } catch {}
    const p = new URLSearchParams(window.location.search);
    if (p.get('mode') === 'present') setPresent(true);
    if (hasCartParams(p)) {
      setSel((cur) => ({ ...cur, ...sanitize(fromParams(p), cat) }));
      setDirty(true);
      autoOpen();
    }
    setHydrated(true);
    // включаем CSS-анимации только после первого кадра, чтобы панель не «доезжала» при загрузке страницы
    requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.setAttribute('data-anim', '')));
  }, [cat, autoOpen]);

  useEffect(() => { document.documentElement.toggleAttribute('data-present', present); }, [present]);
  useEffect(() => { document.documentElement.toggleAttribute('data-panel-open', present || open); }, [present, open]);

  // сохраняем только после действий пользователя, а не значения по умолчанию
  useEffect(() => {
    if (!hydrated || !dirty) return;
    try { localStorage.setItem(CART_KEY, JSON.stringify(sel)); } catch {}
  }, [sel, hydrated, dirty]);

  // Корзина → адресная строка (не создаём записей в истории)
  useEffect(() => {
    if (!hydrated || !dirty) return;
    const q = toQuery(sel) + (present ? '&mode=present' : '');
    window.history.replaceState(window.history.state, '', `${pathname}?${q}${window.location.hash}`);
  }, [sel, dirty, hydrated, present, pathname]);

  const mutate = useCallback((fn: (s: Selection) => Selection) => { setSel(fn); setDirty(true); autoOpen(); }, [autoOpen]);

  // Стабильная ссылка: от неё зависит UrlSync, он не должен срабатывать на каждое изменение корзины
  const applyParams = useCallback((p: URLSearchParams) => {
    setSel((cur) => ({ ...cur, ...sanitize(fromParams(p), cat) }));
    setDirty(true);
    autoOpen();
  }, [cat, autoOpen]);

  const api = useMemo<CartApi>(() => ({
    sel,
    result: calc(cat, sel),
    update: (patch) => mutate((s) => ({ ...s, ...patch })),
    toggleAddon: (id) => mutate((s) => ({ ...s, addons: toggle(s.addons, id) })),
    toggleDish: (id) => mutate((s) => ({ ...s, dishes: toggle(s.dishes, id) })),
    remove: (kind, id) => {
      track('cart_remove', sel.ev, { kind, id });
      mutate((s) => (kind === 'addon' ? { ...s, addons: s.addons.filter((x) => x !== id) } : { ...s, dishes: s.dishes.filter((x) => x !== id) }));
    },
    applyParams,
    shareUrl: (path = '/calc') => `${window.location.origin}${path}?${toQuery(sel)}`,
    panelOpen: present || open,
    openPanel: () => { userCollapsed.current = false; savePanelPref(); setOpen(true); },
    closePanel: () => { userCollapsed.current = true; savePanelPref(); setOpen(false); },
    sheet,
    setSheet,
    present,
    togglePresent: () => setPresent((v) => !v),
    hydrated,
  }), [sel, cat, mutate, applyParams, open, sheet, present, hydrated]);

  return (
    <CartCtx.Provider value={api}>
      {children}
      <Suspense fallback={null}><UrlSync /></Suspense>
    </CartCtx.Provider>
  );
}

// Ссылка с корзиной (например, /calc?event=kyz&set=s27) при переходе внутри сайта → в состояние
function UrlSync() {
  const params = useSearchParams();
  const { sel, applyParams, hydrated } = useCart();
  const cat = useCatalog();
  const latest = useRef(sel);
  latest.current = sel;
  useEffect(() => {
    if (!hydrated || !hasCartParams(params)) return;
    const incoming = toQuery({ ...latest.current, ...sanitize(fromParams(params), cat) });
    if (incoming !== toQuery(latest.current)) applyParams(params);
  }, [params, hydrated, cat, applyParams]);
  return null;
}
