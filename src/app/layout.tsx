import type { Metadata } from 'next';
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

export const metadata: Metadata = {
  title: `Royal Rose — банкеты до ${CONFIG.maxGuests} гостей`,
  description: 'Банкеты и мероприятия в Royal Rose, Шымкент: меню Classic, Exclusive, VIP, Luxury. Посчитайте стоимость за минуту и оставьте заявку на консультацию.',
};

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
