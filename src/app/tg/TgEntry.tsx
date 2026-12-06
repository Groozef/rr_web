'use client';

import { useEffect, useState } from 'react';
import Script from 'next/script';

type WebApp = { initData: string; ready: () => void; expand: () => void };
declare global { interface Window { Telegram?: { WebApp?: WebApp } } }

export function TgEntry({ next }: { next: string }) {
  const [msg, setMsg] = useState('Входим…');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!ready) return;
    const wa = window.Telegram?.WebApp;
    if (!wa?.initData) { setMsg('Откройте это приложение из Telegram-бота Royal Rose.'); return; }
    wa.ready(); wa.expand();
    fetch('/api/tg/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ initData: wa.initData }) })
      .then(async (r) => ({ ok: r.ok, j: await r.json().catch(() => ({})) }))
      .then(({ ok, j }) => { if (ok) window.location.replace(next); else setMsg(j.error ?? 'Не удалось войти'); })
      .catch(() => setMsg('Нет связи с сервером. Попробуйте ещё раз.'));
  }, [ready, next]);

  return (
    <main className="wrap" style={{ maxWidth: 520, padding: '48px 20px' }}>
      <Script src="https://telegram.org/js/telegram-web-app.js" strategy="afterInteractive" onLoad={() => setReady(true)} onReady={() => setReady(true)} />
      <section className="panel"><h1>Royal Rose</h1><p className="muted" role="status">{msg}</p></section>
    </main>
  );
}
