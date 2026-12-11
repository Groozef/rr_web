import type { Metadata, Viewport } from 'next';
import { Onest } from 'next/font/google';
import './globals.css';
import './cart.css';
import './motion.css';
import { Providers } from '@/components/Providers';
import { MobileCart } from '@/modules/configurator/MobileCart';
import { getCatalog } from '@/server/catalog';
import { getSite } from '@/server/site';
import { adminActor } from '@/server/admin';
import { AdminBar } from '@/components/AdminBar';
import { CONFIG } from '@/lib/config';

const onest = Onest({ subsets: ['latin', 'cyrillic'], variable: '--font-onest', display: 'swap' });

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000');

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  openGraph: { type: 'website', locale: 'ru_RU', siteName: 'Royal Rose', title: `Royal Rose — банкеты до ${CONFIG.maxGuests} гостей`, description: 'Банкетный зал в Шымкенте. Соберите банкет и узнайте стоимость за минуту.' },
  title: `Royal Rose — банкеты до ${CONFIG.maxGuests} гостей`,
  description: 'Банкеты и мероприятия в Royal Rose, Шымкент: меню Classic, Exclusive, VIP, Luxury. Посчитайте стоимость за минуту и оставьте заявку на консультацию.',
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#f4f2ee' };

export const dynamic = 'force-dynamic';

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [catalog, site, actor] = await Promise.all([getCatalog(), getSite(), adminActor()]);
  return (
    <html lang="ru" className={onest.variable}>
      <body>
        <Providers catalog={catalog} site={site} admin={actor ? { actor } : null}>
          <AdminBar />
          {children}
          <MobileCart />
        </Providers>
      </body>
    </html>
  );
}
