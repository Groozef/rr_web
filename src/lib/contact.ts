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
  instagramResto: 'https://www.instagram.com/royalrose_restobar', // страница бара (уточнить, что это лаундж-бар)
};

// Контент-заглушки: заменим, когда придут данные от заказчика.
export const BUSINESS = {
  // Телефоны из меню ресторана
  whatsappPhone: '+7 778 553 60 60',
  reservePhone: '+7 778 970 60 60', // бронь и информация
  decorPhone: '+7 775 765 99 94', // Decor Studio
  address: 'Проспект Байдибек би, 3',
  hours: 'ежедневно 10:00–24:00',
  parking: '3 парковки',
  rating: '4.9',
  ratingCount: '4 395', // оценок в 2ГИС (карточка зала торжеств, на 04.12.2026; из них 2 300 с текстом)
};
