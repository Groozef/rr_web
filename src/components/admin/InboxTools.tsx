'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CATEGORY_LABEL, type Category } from '@/lib/classify';

export function InboxButtons({ id, archived }: { id: string; archived: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function act(action: string, extra: object = {}) {
    setBusy(true); setError('');
    const res = await fetch(`/api/admin/inbox/${id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, ...extra }) });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(data.error ?? 'Ошибка');
    if (action === 'lead' && data.id) router.push(`/admin/leads/${data.id}`); else router.refresh();
  }
  async function remove() {
    if (!window.confirm('Удалить сообщение навсегда?')) return;
    setBusy(true);
    const res = await fetch(`/api/admin/inbox/${id}`, { method: 'DELETE' });
    setBusy(false);
    if (!res.ok) return setError((await res.json().catch(() => ({}))).error ?? 'Ошибка');
    router.refresh();
  }

  return (
    <span className="btn-row" style={{ gap: 6 }}>
      {!archived && <button className="btn btn-sm" disabled={busy} onClick={() => act('lead')}>Создать заявку</button>}
      {!archived && <button className="btn btn-chip btn-sm" disabled={busy} onClick={() => act('archive')}>В архив</button>}
      {archived && <button className="btn btn-chip btn-sm" disabled={busy} onClick={() => act('restore')}>Вернуть</button>}
      {archived && <button className="btn btn-chip btn-sm" disabled={busy} onClick={remove}>Удалить навсегда</button>}
      {error && <span className="err" role="alert">{error}</span>}
    </span>
  );
}

export function CategorySelect({ id, value }: { id: string; value: string }) {
  const router = useRouter();
  return (
    <select className="input" style={{ padding: '6px 8px', fontSize: 13 }} value={value} aria-label="Категория"
      onChange={async (e) => { await fetch(`/api/admin/inbox/${id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'category', category: e.target.value }) }); router.refresh(); }}>
      {(Object.keys(CATEGORY_LABEL) as Category[]).map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
    </select>
  );
}
