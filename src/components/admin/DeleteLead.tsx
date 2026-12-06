'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

/** Окончательное удаление заявки из архива (с подтверждением). */
export function DeleteLead({ leadId, redirect = true }: { leadId: string; redirect?: boolean }) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function remove() {
    if (!window.confirm('Удалить заявку навсегда? Это нельзя отменить.')) return;
    setBusy(true); setError('');
    const res = await fetch(`/api/admin/leads/${leadId}`, { method: 'DELETE' });
    setBusy(false);
    if (!res.ok) return setError((await res.json().catch(() => ({}))).error ?? 'Ошибка');
    if (redirect) router.push('/admin?tab=archive'); else router.refresh();
  }

  return (
    <span>
      <button className="btn btn-chip btn-sm" disabled={busy} onClick={remove}>Удалить навсегда</button>
      {error && <span className="err" role="alert" style={{ marginLeft: 8 }}>{error}</span>}
    </span>
  );
}
