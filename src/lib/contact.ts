const PHONE = process.env.NEXT_PUBLIC_WA_PHONE ?? '';

export const waLink = (text?: string) => {
  const base = `https://wa.me/${PHONE}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
};

// Контент-заглушки: заменим, когда придут данные от заказчика.
export const BUSINESS = {
  address: 'Проспект Байдибек би, 3',
  hours: 'ежедневно 10:00–24:00',
  parking: '3 парковки',
  rating: '4.9',
  ratingCount: '4 365',
  reviewsCount: '2 294',
};
