'use client';

import Link from 'next/link';
import { useAdmin } from './ctx';

/** Кнопка «✎ Изменить» рядом с блоком. Показывается только вошедшему администратору, ведёт в нужный раздел админки. */
export function EditLink({ href, label = 'Изменить', className = '' }: { href: string; label?: string; className?: string }) {
  const admin = useAdmin();
  if (!admin) return null;
  return <Link href={href} className={`editpill ${className}`} title="Открыть в админке">✎ {label}</Link>;
}
