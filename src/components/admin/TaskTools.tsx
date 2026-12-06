'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function AddTask({ users }: { users: { id: string; name: string }[] }) {
  const router = useRouter();
  const [f, setF] = useState({ title: '', assigneeId: '', dueAt: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError('');
    const res = await fetch('/api/admin/tasks', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) });
    setBusy(false);
    if (!res.ok) return setError((await res.json().catch(() => ({}))).error ?? 'Ошибка');
    setF({ title: '', assigneeId: f.assigneeId, dueAt: '' }); router.refresh();
  }

  return (
    <form onSubmit={submit} className="panel" style={{ maxWidth: 640 }}>
      <h2 style={{ fontSize: 20, fontWeight: 800 }}>Новая задача</h2>
      <label className="field-label">Что сделать<input className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} required minLength={2} maxLength={200} /></label>
      <label className="field-label">Кому
        <select className="input" value={f.assigneeId} onChange={(e) => setF({ ...f, assigneeId: e.target.value })}>
          <option value="">Руководителю (без исполнителя)</option>
          {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
      </label>
      <label className="field-label">Срок (по времени Казахстана)<input className="input" type="datetime-local" value={f.dueAt.replace(' ', 'T')} onChange={(e) => setF({ ...f, dueAt: e.target.value.replace('T', ' ') })} /></label>
      {error && <div className="err" role="alert">{error}</div>}
      <button className="btn" disabled={busy}>Добавить</button>
    </form>
  );
}

export function TaskButtons({ id, done }: { id: string; done: boolean }) {
  const router = useRouter();
  const act = async (fn: () => Promise<unknown>) => { await fn(); router.refresh(); };
  return (
    <span className="btn-row" style={{ gap: 6 }}>
      <button className="btn btn-chip btn-sm" onClick={() => act(() => fetch(`/api/admin/tasks/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: done ? 'open' : 'done' }) }))}>{done ? 'Вернуть' : 'Готово'}</button>
      <button className="btn btn-chip btn-sm" aria-label="Удалить задачу" onClick={() => window.confirm('Удалить задачу?') && act(() => fetch(`/api/admin/tasks/${id}`, { method: 'DELETE' }))}>✕</button>
    </span>
  );
}
