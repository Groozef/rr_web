'use client';

import { useEffect, useMemo, useState } from 'react';
import { useCatalog } from '@/components/ctx';
import { useCart } from '@/modules/configurator/store';
import { track } from '@/modules/configurator/track';
import { recommend, type Rec, type RecStat } from '@/lib/recommend';

type Data = { priors: Record<string, number>; stats: Record<string, RecStat> };
const cache = new Map<string, Data>(); // данные по мероприятию, грузим один раз за визит
const shown = new Set<string>(); // что уже залогировали как «показано» в этой сессии

/** Рекомендации для текущей корзины. enabled=false — не логируем показы (панель свёрнута). */
export function useRecs(enabled: boolean): Rec[] {
  const cat = useCatalog();
  const { sel } = useCart();
  const [data, setData] = useState<Data>(() => cache.get(sel.ev) ?? { priors: {}, stats: {} });

  useEffect(() => {
    const hit = cache.get(sel.ev);
    if (hit) { setData(hit); return; }
    let alive = true;
    fetch(`/api/recommendations?event=${encodeURIComponent(sel.ev)}`)
      .then((r) => r.json())
      .then((d: Data) => { const v = { priors: d.priors ?? {}, stats: d.stats ?? {} }; cache.set(sel.ev, v); if (alive) setData(v); })
      .catch(() => {});
    return () => { alive = false; };
  }, [sel.ev]);

  const recs = useMemo(() => recommend({ catalog: cat, sel, priors: data.priors, stats: data.stats }), [cat, sel, data]);

  useEffect(() => {
    if (!enabled) return;
    for (const r of recs) {
      const k = `${sel.ev}|${r.key}`;
      if (!shown.has(k)) { shown.add(k); track('rec_shown', sel.ev, { key: r.key, kind: r.kind, id: r.id }); }
    }
  }, [recs, enabled, sel.ev]);

  return recs;
}
