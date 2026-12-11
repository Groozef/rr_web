import type { Metadata } from 'next';
import { Shell } from '@/modules/configurator/Shell';
import { SetsSection, ExtrasSection } from '@/components/about/Sections';
import { SubPage } from '@/components/about/SubPage';

export const metadata: Metadata = {
  title: 'Меню и цены банкета — Royal Rose, Шымкент',
  description: 'Тарифы Classic, Exclusive, VIP и Luxury, цена за гостя, дополнительные услуги банкетного зала Royal Rose в Шымкенте.',
  alternates: { canonical: '/prices' },
};

export default function Page() {
  return (
    <Shell>
      <SubPage cta={false}>
        <SetsSection />
        <ExtrasSection />
      </SubPage>
    </Shell>
  );
}
