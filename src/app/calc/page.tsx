import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Constructor } from './Constructor';

export const metadata: Metadata = {
  title: 'Конструктор тоя — Royal Rose',
  description: 'Выберите мероприятие, гостей и сет — стоимость тоя считается сразу.',
};

export default function Page() {
  return (
    <Suspense>
      <Constructor />
    </Suspense>
  );
}
