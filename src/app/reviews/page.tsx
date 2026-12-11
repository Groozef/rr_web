import type { Metadata } from 'next';
import { getSite } from '@/server/site';
import { ReviewsSection } from '@/components/about/Sections';
import { SubPage } from '@/components/about/SubPage';

export const metadata: Metadata = {
  title: 'Отзывы о Royal Rose — рейтинг в 2ГИС',
  description: 'Отзывы гостей банкетного зала Royal Rose в Шымкенте и рейтинг в 2ГИС.',
  alternates: { canonical: '/reviews' },
};

export default async function Page() {
  const site = await getSite();
  return (
    <SubPage>
      <ReviewsSection site={site} />
    </SubPage>
  );
}
