// DTO каталога — общие для сервера и клиента (без Prisma-типов).
export type EventDTO = { id: string; name: string; nameKk: string };
export type HallDTO = { id: string; name: string; capacity: number | null; note: string | null; imageUrl: string | null };
export type SetSection = {
  title: string;
  lines: string[];
  pick?: number; // сколько позиций клиент выбирает в этом разделе (входит в тариф, цену не меняет)
  options?: string[]; // варианты на выбор; пока список блюд не получен от ресторана, пусто
  other?: boolean; // можно написать своё блюдо (например, национальное), согласует менеджер
};
export type SetDTO = {
  id: string;
  name: string;
  pricePerGuest: number;
  description: string;
  badge: string | null;
  imageUrl?: string | null; // фото тарифа из админки
  ctaLabel?: string | null; // свой текст кнопки выбора
  dishIds: string[]; // блюда, входящие в сет (задел под позиции à la carte)
  sections: SetSection[]; // состав тарифа из меню
};
export type CategoryDTO = { id: string; name: string };
export type DishDTO = {
  id: string;
  categoryId: string;
  name: string;
  note: string;
  pricePerTable: number;
  popular: boolean;
  imageUrl?: string | null;
};
export type AddonMode = 'fixed' | 'from' | 'request' | 'included' | 'auto'; // included — всегда в расчёте, видна как «Включено»; auto — всегда в расчёте, карточки нет
export type AddonDTO = { id: string; name: string; price: number; imageUrl?: string | null; hallPrices?: Record<string, number>; mode?: AddonMode; note?: string | null };

export type Catalog = {
  events: EventDTO[];
  halls: HallDTO[];
  sets: SetDTO[];
  categories: CategoryDTO[];
  dishes: DishDTO[];
  addons: AddonDTO[];
};

// Выбор пользователя в конструкторе
export type Selection = {
  ev: string;
  guests: number;
  hall?: string; // ручной выбор зала; пусто = подбирается автоматически по числу гостей
  set: string;
  addons: string[];
  dishes: string[];
  picks?: Record<string, string[]>; // выбор внутри тарифа: название раздела → выбранные варианты
  custom?: Record<string, string>; // «своё блюдо» по разделу
  notes?: string; // пожелания по меню
  evNote?: string; // краткое описание, если мероприятие «Другое»
};

export type Recommendation = {
  type: 'addon' | 'dish';
  id: string;
  label: string;
  price: number;
  unit: 'event' | 'table';
};
