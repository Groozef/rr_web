'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function AddMember() {
  const router = useRouter();
  const [telegramId, setId] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('manager');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError('');
    const res = await fetch('/api/admin/team', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ telegramId, name, role }) });
    setBusy(false);
    if (!res.ok) return setError((await res.json().catch(() => ({}))).error ?? 'Ошибка');
    setId(''); setName(''); router.refresh();
  }

  return (
    <form onSubmit={submit} className="panel" style={{ maxWidth: 560 }}>
      <h2 style={{ fontSize: 20, fontWeight: 800 }}>Добавить сотрудника</h2>
      <p className="muted small">Сотрудник пишет боту команду /start и присылает вам Telegram ID, который бот покажет.</p>
      <label className="field-label">Telegram ID<input className="input" inputMode="numeric" value={telegramId} onChange={(e) => setId(e.target.value)} required /></label>
      <label className="field-label">Имя<input className="input" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={60} /></label>
      <label className="field-label">Роль
        <select className="input" value={role} onChange={(e) => setRole(e.target.value)}><option value="manager">Менеджер</option><option value="owner">Руководитель</option></select>
      </label>
      {error && <div className="err" role="alert">{error}</div>}
      <button className="btn" disabled={busy}>Добавить</button>
    </form>
  );
}

export function ToggleMember({ id, active }: { id: string; active: boolean }) {
  const router = useRouter();
  return <button className="btn btn-chip btn-sm" onClick={async () => { await fetch(`/api/admin/team/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ active: !active }) }); router.refresh(); }}>{active ? 'Отключить' : 'Включить'}</button>;
}
