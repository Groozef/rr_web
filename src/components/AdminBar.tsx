'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAdmin } from './ctx';

/** Полоса «Режим администратора» над сайтом: видна только вошедшему менеджеру, на страницах админки её нет. */
export function AdminBar() {
  const admin = useAdmin();
  const path = usePathname();
  const router = useRouter();
  if (!admin || path.startsWith('/admin')) return null;
  return (
    <div className="adminbar" role="region" aria-label="Режим администратора">
      <span><b>Режим администратора</b> · {admin.actor}. Нажмите «✎ Изменить» рядом с блоком, чтобы поправить его.</span>
      <span className="adminbar-links">
        <Link href="/admin/site">Контакты и логотип</Link>
        <Link href="/admin/catalog">Меню и цены</Link>
        <Link href="/admin">Заявки</Link>
        <button type="button" onClick={async () => { await fetch('/api/admin/logout', { method: 'POST' }); router.refresh(); }}>Выйти</button>
      </span>
    </div>
  );
}
