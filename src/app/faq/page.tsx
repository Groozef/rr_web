import type { Metadata } from 'next';
import { HowSection, RulesSection, FaqSection } from '@/components/about/Sections';
import { SubPage } from '@/components/about/SubPage';

export const metadata: Metadata = {
  title: 'Вопросы и правила — Royal Rose, Шымкент',
  description: 'Как забронировать банкет, что важно знать, ответы на частые вопросы: гости за столом, напитки, оформление, предоплата.',
  alternates: { canonical: '/faq' },
};

export default function Page() {
  return (
    <SubPage>
      <HowSection />
      <RulesSection />
      <FaqSection />
    </SubPage>
  );
}
