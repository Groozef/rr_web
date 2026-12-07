// Иконки: линейные, 24×24, цвет берут у текста (currentColor). Без внешних библиотек.
import type { ReactNode } from 'react';

const P: Record<string, ReactNode> = {
  instagram: (<><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.3" cy="6.7" r="0.8" fill="currentColor" stroke="none" /></>),
  pin: (<><path d="M12 21s-7-6.2-7-11a7 7 0 1 1 14 0c0 4.8-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" /></>),
  kitchen: (<><path d="M3 18h18" /><path d="M5 18a7 7 0 0 1 14 0" /><path d="M12 8V6" /><circle cx="12" cy="5" r="1" /></>),
  bar: (<><path d="M4 4h16l-8 9z" /><path d="M12 13v7" /><path d="M8 20h8" /></>),
  star: (<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z" />),
  leaf: (<><path d="M5 19c0-8 5-13 14-14 0 9-5 14-13 14z" /><path d="M5 19l8-8" /></>),
  plate: (<><path d="M3 14h18a9 6 0 0 1-18 0z" /><path d="M9 4c-1 1 1 2 0 4" /><path d="M13 4c-1 1 1 2 0 4" /></>),
  flame: (<path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 2 2 2 0-3-1-5 1-8z" />),
  cake: (<><path d="M5 20h14" /><path d="M6 20v-6h12v6" /><path d="M6 14c0-3 2.5-5 6-5s6 2 6 5" /><path d="M12 9V6" /></>),
  fork: (<><path d="M8 3v6a3 3 0 0 0 3 3v9" /><path d="M5 3v6" /><path d="M11 3v6" /><path d="M17 3c-2 2-2 6 0 8v10" /></>),
  pizza: (<><path d="M12 21L4 6a14 14 0 0 1 16 0z" /><path d="M10 9h.01M14 11h.01M12 15h.01" strokeWidth="2.6" /></>),
  bowl: (<><path d="M3 11h18a9 7 0 0 1-18 0z" /><path d="M8 11c0-3 2-5 5-6 0 3-1 5-3 6" /></>),
  drop: (<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z" />),
  soup: (<><path d="M4 12h16a8 7 0 0 1-16 0z" /><path d="M9 4c-1 1 1 2 0 4" /><path d="M14 4c-1 1 1 2 0 4" /></>),
  roll: (<><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="4" /><circle cx="12" cy="12" r="0.8" fill="currentColor" stroke="none" /></>),
  snow: (<><path d="M12 3v18" /><path d="M4.2 7.5l15.6 9" /><path d="M19.8 7.5l-15.6 9" /></>),
  skewer: (<><path d="M4 20L20 4" /><circle cx="8" cy="16" r="2.2" /><circle cx="12" cy="12" r="2.2" /><circle cx="16" cy="8" r="2.2" /></>),
  glass: (<><path d="M7 3h10l-1 8a4 4 0 0 1-8 0z" /><path d="M12 15v6" /><path d="M9 21h6" /></>),
  snifter: (<><path d="M8 4h8c2 5 1 9-4 9S6 9 8 4z" /><path d="M12 13v6" /><path d="M9 19h6" /></>),
  rocks: (<><path d="M5 6h14l-1.5 13h-11z" /><path d="M6 11h12" /></>),
  bottle: (<><path d="M10 3h4v4l2 3v10a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V10l2-3z" /><path d="M8 14h8" /></>),
  mug: (<><path d="M5 6h10v14H5z" /><path d="M15 9h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-3" /><path d="M8 10v6M11 10v6" /></>),
  cup: (<><path d="M5 10h11v4a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z" /><path d="M16 11h2a2 2 0 0 1 0 4h-2" /><path d="M8 3v3M12 3v3" /></>),
  tall: (<><path d="M7 6h10l-1.4 14H8.4z" /><path d="M13 2l2 4" /></>),
  citrus: (<><circle cx="12" cy="12" r="8" /><path d="M12 4v16M4 12h16M6.3 6.3l11.4 11.4M17.7 6.3L6.3 17.7" /></>),
  flute: (<><path d="M9 3h6l-1 8a2 2 0 0 1-4 0z" /><path d="M12 13v7" /><path d="M9 20h6" /></>),
  dot: (<circle cx="12" cy="12" r="3" />),
};

export type IconName = keyof typeof P;

export function Icon({ name, size = 18 }: { name: string; size?: number }) {
  return (
    <svg className="ico" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {P[name] ?? P.dot}
    </svg>
  );
}

/** Иконка группы меню рестобара по названию. */
export function groupIcon(name: string): string {
  const n = name.toLowerCase();
  const rules: [RegExp, string][] = [
    [/заказ/, 'star'], [/гарнир/, 'leaf'], [/горячие блюда/, 'plate'], [/горячие закуски/, 'flame'], [/десерт/, 'cake'], [/паста/, 'fork'],
    [/пицц/, 'pizza'], [/салат/, 'bowl'], [/соус/, 'drop'], [/суп/, 'soup'], [/суши|ролл/, 'roll'], [/холодные/, 'snow'], [/шашлык/, 'skewer'],
    [/аперитив|ликёр|ликер|вермут|настойк|шот/, 'glass'], [/бренди|коньяк/, 'snifter'], [/виски/, 'rocks'], [/водка|джин|ром|текила/, 'bottle'],
    [/пиво|закуски к пиву/, 'mug'], [/коктейл/, 'glass'], [/кофе|чай/, 'cup'], [/лимонад|милкшейк|смузи/, 'tall'], [/фреш/, 'citrus'],
    [/прохладительн/, 'bottle'], [/шампанск|игрист|вин/, 'flute'],
  ];
  return rules.find(([re]) => re.test(n))?.[1] ?? 'dot';
}
