'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function AdminLogin() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError('');
    const res = await fetch('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) });
    setBusy(false);
    if (res.ok) router.refresh();
    else setError((await res.json().catch(() => ({}))).error ?? 'Ошибка входа');
  }

  return (
    <form onSubmit={submit} className="panel" style={{ maxWidth: 420 }}>
      <h1>Вход для менеджера</h1>
      <label className="field-label">Пароль
        <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoFocus required autoComplete="current-password" />
      </label>
      {error && <div className="err" role="alert">{error}</div>}
      <button className="btn" disabled={busy}>Войти</button>
      <p className="muted small" style={{ marginBottom: 0 }}>Сотрудникам удобнее без пароля: в Telegram-боте команда /admin присылает ссылку для входа.</p>
    </form>
  );
}

export function LogoutButton() {
  const router = useRouter();
  return (
    <button className="btn btn-chip btn-sm" onClick={async () => { await fetch('/api/admin/logout', { method: 'POST' }); router.refresh(); }}>Выйти</button>
  );
}

/** Показывает выданную ссылку: скопировать и отправить клиенту в WhatsApp. */
export function IssuedLink({ url, ttl, ttlHours, phone, text }: { url: string; ttl?: number; ttlHours?: number; phone?: string; text: string }) {
  const [copied, setCopied] = useState(false);
  const digits = (phone ?? '').replace(/\D/g, '');
  const wa = `https://wa.me/${digits}?text=${encodeURIComponent(`${text} ${url}`)}`;
  return (
    <div className="issued">
      <div className="muted small">{ttlHours ? `Личная ссылка, действует ${ttlHours} ч (${ttlHours / 24} суток): её откроет только первый, кто нажмёт «Открыть».` : `Одноразовая ссылка, действует ${ttl} минут.`} Покажется один раз, скопируйте сейчас:</div>
      <input className="input" readOnly value={url} onFocus={(e) => e.currentTarget.select()} />
      <div className="btn-row" style={{ gap: 8 }}>
        <button type="button" className="btn btn-sm" onClick={async () => { try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch {} }}>{copied ? 'Скопировано ✓' : 'Скопировать'}</button>
        {digits && <a className="btn btn-chip btn-sm" href={wa} target="_blank" rel="noopener">Отправить в WhatsApp</a>}
      </div>
    </div>
  );
}
