import type { Metadata } from 'next';
import { Checkout } from './Checkout';

export const metadata: Metadata = {
  title: 'Оформление банкета — Royal Rose',
  description: 'Проверьте расчёт, выберите дату и отправьте заявку: менеджер свяжется с вами.',
};

export default function Page() {
  return <Checkout />;
}
