import type { Metadata } from 'next';
import { Checkout } from './calc/Checkout';
import { getSite } from '@/server/site';
import { CONFIG } from '@/lib/config';

export const metadata: Metadata = {
  title: `Банкетный зал Royal Rose в Шымкенте — до ${CONFIG.maxGuests} гостей`,
  description: 'Соберите банкет шаг за шагом: мероприятие и гости, меню, дополнительные услуги. Стоимость за минуту, менеджер подтвердит дату. Royal Rose, Шымкент.',
  alternates: { canonical: '/' },
};

/** Главная: клиента по шагам ведут к заявке. Подробное меню, цены и залы лежат на /about. */
export default async function Home() {
  const site = await getSite();
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'EventVenue',
    name: 'Royal Rose',
    description: `Банкетный зал в Шымкенте, до ${CONFIG.maxGuests} гостей`,
    address: { '@type': 'PostalAddress', streetAddress: site.address, addressLocality: 'Шымкент', addressCountry: 'KZ' },
    telephone: site.reservePhone || site.whatsappPhone,
    ...(site.email ? { email: site.email } : {}),
    maximumAttendeeCapacity: CONFIG.maxGuests,
    openingHours: site.hours,
    sameAs: [site.instagram, site.gis].filter(Boolean),
    ...(Number(site.rating) > 0 ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: site.rating, ratingCount: Number(String(site.ratingCount).replace(/[^0-9]/g, '')) || undefined } } : {}),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\u003c') }} />
      <Checkout home />
    </>
  );
}
