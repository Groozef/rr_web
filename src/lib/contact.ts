const PHONE = process.env.NEXT_PUBLIC_WA_PHONE ?? '';

export const waLink = (text?: string) => {
  const base = `https://wa.me/${PHONE}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
};

/** Поделиться текстом через WhatsApp: без номера, пользователь сам выбирает, кому отправить. */
export const waShare = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`;

// Внешние страницы заведения (источник: карточка зала в 2ГИС и поиск). Проверить, что аккаунты официальные.
export const LINKS = {
  instagram: 'https://www.instagram.com/royalrose_ballroom', // ссылка с карточки 2ГИС
  gis: 'https://2gis.kz/shymkent/firm/70000001030294452',
  gisReviews: 'https://2gis.kz/shymkent/firm/70000001030294452/tab/reviews',
  gisResto: 'https://2gis.kz/shymkent/firm/70000001082455378',
  instagramResto: 'https://www.instagram.com/royalrose_restobar',
};

// Контент-заглушки: заменим, когда придут данные от заказчика.
export const BUSINESS = {
  address: 'Проспект Байдибек би, 3',
  hours: 'ежедневно 10:00–24:00',
  parking: '3 парковки',
  rating: '4.9',
  ratingCount: '4 380', // оценок в 2ГИС (по карточке зала торжеств)
};
