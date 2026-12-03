import type { Metadata } from 'next';
import { Menu } from './Menu';

export const metadata: Metadata = {
  title: 'Меню и цены · Royal Rose',
  description: 'Четыре меню Royal Rose: Classic, Exclusive, VIP и Luxury. Состав, цены за гостя и дополнительные услуги.',
};

export default function Page() {
  return <Menu />;
}
