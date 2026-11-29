'use client';

import { useEffect, useMemo, useState } from 'react';
import { useCatalog } from '@/components/ctx';
import { useCart } from '@/modules/configurator/store';
import { track } from '@/modules/configurator/track';
import { pickRecommendations, type Rec, type Scores } from './rules';

const cache = new Map<string, Scores>(); // веса по мероприятию, грузим один раз за визит
const shown = new Set<string>(); // что уже залогировали как «показано» в этой сессии

/** Рекомендации для текущей корзины. enabled=false — не логируем показы (панель свёрнута). */
export function useRecs(enabled: boolean): Rec[] {
  const cat = useCatalog();
  const { sel } = useCart();
  const [scores, setScores] = useState<Scores>(() => cache.get(sel.ev) ?? {});

  useEffect(() => {
    const hit = cache.get(sel.ev);
    if (hit) { setScores(hit); return; }
    let alive = true;
    fetch(`/api/recommendations?event=${encodeURIComponent(sel.ev)}`)
      .then((r) => r.json())
      .then((d: { scores: Scores }) => { cache.set(sel.ev, d.scores); if (alive) setScores(d.scores); })
      .catch(() => {});
    return () => { alive = false; };
  }, [sel.ev]);

  const recs = useMemo(() => pickRecommendations({ catalog: cat, sel, scores }), [cat, sel, scores]);

  useEffect(() => {
    if (!enabled) return;
    for (const r of recs) {
      const k = `${sel.ev}|${r.key}`;
      if (!shown.has(k)) { shown.add(k); track('rec_shown', sel.ev, { key: r.key, kind: r.kind, id: r.id }); }
    }
  }, [recs, enabled, sel.ev]);

  return recs;
}
