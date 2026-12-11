'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

/** Кнопки результата звонка по заявке. */
export function CallButtons({ id, result }: { id: string; result: string | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function set(r: 'reached' | 'missed' | 'reset') {
    setBusy(true);
    await fetch('/api/admin/calls', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, result: r }) });
    setBusy(false);
    router.refresh();
  }
  return (
    <div className="btn-row" style={{ gap: 8, flexWrap: 'wrap' }}>
      <button className={`btn btn-sm ${result === 'reached' ? '' : 'btn-chip'}`} disabled={busy} onClick={() => set(result === 'reached' ? 'reset' : 'reached')}>{result === 'reached' ? '✓ Дозвонился' : 'Дозвонился'}</button>
      <button className={`btn btn-sm ${result === 'missed' ? '' : 'btn-chip'}`} disabled={busy} onClick={() => set(result === 'missed' ? 'reset' : 'missed')}>{result === 'missed' ? '✗ Недозвон' : 'Недозвон'}</button>
    </div>
  );
}
