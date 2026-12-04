'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

/** Заявка вручную: клиент написал в WhatsApp, позвонил или пришёл с 2ГИС. */
export function NewLead() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [source, setSource] = useState('whatsapp');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError('');
    const res = await fetch('/api/admin/leads', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, phone, source }) });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(data.error ?? 'Ошибка');
    router.push(`/admin/leads/${data.id}`);
  }

  if (!open) return <button className="btn btn-sm" onClick={() => setOpen(true)}>+ Новая заявка вручную</button>;
  return (
    <form onSubmit={submit} className="panel" style={{ maxWidth: 560 }}>
      <h2 style={{ fontSize: 20, fontWeight: 800 }}>Новая заявка</h2>
      <label className="field-label">Имя<input className="input" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={60} autoFocus /></label>
      <label className="field-label">Телефон (с кодом страны, например +7 777 123 45 67)<input className="input" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required /></label>
      <label className="field-label">Откуда клиент
        <select className="input" value={source} onChange={(e) => setSource(e.target.value)}>
          <option value="whatsapp">WhatsApp</option><option value="2gis">2ГИС</option><option value="instagram">Instagram</option><option value="call">Звонок</option><option value="other">Другое</option>
        </select>
      </label>
      {error && <div className="err" role="alert">{error}</div>}
      <div className="btn-row" style={{ gap: 8 }}>
        <button className="btn" disabled={busy}>Создать</button>
        <button type="button" className="btn btn-chip" onClick={() => setOpen(false)}>Отмена</button>
      </div>
    </form>
  );
}
