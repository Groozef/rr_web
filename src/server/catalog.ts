import { db } from './db';
import type { Catalog, SetSection } from '@/lib/types';

/** all: true отдаёт и архивные тарифы и допы. Нужно там, где разбираются уже созданные заявки и договоры. */
export async function getCatalog(opts: { all?: boolean } = {}): Promise<Catalog> {
  const act = opts.all ? {} : { active: true };
  const [events, halls, sets, categories, dishes, addons] = await Promise.all([
    db.eventType.findMany({ orderBy: { sort: 'asc' } }),
    db.hall.findMany({ orderBy: { sort: 'asc' } }),
    db.menuSet.findMany({ where: act, orderBy: { sort: 'asc' }, include: { dishes: true } }),
    db.dishCategory.findMany({ orderBy: { sort: 'asc' } }),
    db.dish.findMany({ where: opts.all ? {} : { active: true }, orderBy: { id: 'asc' } }),
    db.addon.findMany({ where: act, orderBy: { sort: 'asc' } }),
  ]);

  return {
    events: events.map((e) => ({ id: e.id, name: e.name, nameKk: e.nameKk })),
    halls: halls.map((h) => ({ id: h.id, name: h.name, capacity: h.capacity, note: h.note, imageUrl: h.imageUrl })),
    sets: sets.map((s) => ({
      id: s.id, name: s.name, pricePerGuest: s.pricePerGuest, description: s.description,
      badge: s.badge, imageUrl: s.imageUrl, ctaLabel: s.ctaLabel, dishIds: s.dishes.map((d) => d.dishId),
      sections: Array.isArray(s.details) ? (s.details as unknown as SetSection[]) : [],
    })),
    categories: categories.map((c) => ({ id: c.id, name: c.name })),
    dishes: dishes.map((d) => ({
      id: d.id, categoryId: d.categoryId, name: d.name, note: d.note,
      pricePerTable: d.pricePerTable, popular: d.popular, imageUrl: d.imageUrl,
    })),
    addons: addons.map((a) => ({
      id: a.id, name: a.name, price: a.price, imageUrl: a.imageUrl, mode: (a.mode as 'fixed' | 'from' | 'request') ?? 'fixed', note: a.note,
      hallPrices: a.hallPrices && typeof a.hallPrices === 'object' ? (a.hallPrices as Record<string, number>) : undefined,
    })),
  };
}
