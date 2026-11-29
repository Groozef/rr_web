import type { Metadata } from 'next';
import { Menu } from './Menu';

export const metadata: Metadata = {
  title: 'Меню — добавить к сету · Royal Rose',
  description: 'Блюда и цены за стол. Добавьте позиции к сету и посмотрите итог.',
};

export default function Page() {
  return <Menu />;
}
