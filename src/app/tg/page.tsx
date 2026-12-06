import type { Metadata } from 'next';
import { TgEntry } from './TgEntry';

export const metadata: Metadata = { title: 'Royal Rose', robots: { index: false, follow: false } };

// Точка входа Telegram-мини-приложения: проверяет подпись Telegram и ведёт в админку.
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const safe = typeof next === 'string' && /^\/admin(\/[A-Za-z0-9_\-/]*)?$/.test(next) ? next : '/admin';
  return <TgEntry next={safe} />;
}
