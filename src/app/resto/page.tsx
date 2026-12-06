import type { Metadata } from 'next';
import { getRestoMenu } from '@/server/resto';
import { RestoMenu } from './RestoMenu';

export const metadata: Metadata = {
  title: 'Рестобар: меню и цены · Royal Rose',
  description: 'Меню рестобара Royal Rose в Шымкенте: кухня (закуски, салаты, паста, пицца, суши, шашлыки) и бар. Цены в тенге.',
};

export const revalidate = 600;

export default async function Page() {
  const menu = await getRestoMenu();
  return <RestoMenu menu={menu} />;
}
