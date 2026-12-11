import type { Metadata } from 'next';
import { getCatalog } from '@/server/catalog';
import { HallsSection } from '@/components/about/Sections';
import { SubPage } from '@/components/about/SubPage';

export const metadata: Metadata = {
  title: 'Залы Royal Rose — малый и большой зал, лаундж-бар',
  description: 'Малый зал на 100–228 гостей, большой зал на 250–700 гостей и лаундж-бар. Банкетный зал Royal Rose, Шымкент.',
  alternates: { canonical: '/halls' },
};

export default async function Page() {
  const cat = await getCatalog();
  return (
    <SubPage>
      <HallsSection cat={cat} />
    </SubPage>
  );
}
