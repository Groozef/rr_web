import type { Metadata } from 'next';
import { Onest } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/Providers';
import { getCatalog } from '@/server/catalog';

const onest = Onest({ subsets: ['latin', 'cyrillic'], variable: '--font-onest', display: 'swap' });

export const metadata: Metadata = {
  title: 'Royal Rose — той до 1000 гостей',
  description: 'Выберите сет, посчитайте стоимость тоя за минуту и узнайте свободные даты в Royal Rose.',
};

export const dynamic = 'force-dynamic';

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const catalog = await getCatalog();
  return (
    <html lang="ru" className={onest.variable}>
      <body>
        <Providers catalog={catalog}>{children}</Providers>
      </body>
    </html>
  );
}
