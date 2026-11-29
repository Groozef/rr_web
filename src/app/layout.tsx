import type { Metadata } from 'next';
import { Onest } from 'next/font/google';
import './globals.css';
import './cart.css';
import { Providers } from '@/components/Providers';
import { MobileCart } from '@/modules/configurator/MobileCart';
import { getCatalog } from '@/server/catalog';
import { CONFIG } from '@/lib/config';

const onest = Onest({ subsets: ['latin', 'cyrillic'], variable: '--font-onest', display: 'swap' });

export const metadata: Metadata = {
  title: `Royal Rose — той до ${CONFIG.maxGuests} гостей`,
  description: 'Выберите сет, посчитайте стоимость тоя за минуту и узнайте свободные даты в Royal Rose.',
};

export const dynamic = 'force-dynamic';

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const catalog = await getCatalog();
  return (
    <html lang="ru" className={onest.variable}>
      <body>
        <Providers catalog={catalog}>
          {children}
          <MobileCart />
        </Providers>
      </body>
    </html>
  );
}
