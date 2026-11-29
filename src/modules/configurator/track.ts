'use client';

// Лёгкая отправка событий интерфейса на /api/events (пачками, не блокируя UI).
export type TrackType = 'rec_shown' | 'rec_click' | 'cart_remove';
type Item = { type: TrackType; eventId: string; payload: Record<string, unknown> };

const buffer: Item[] = [];
let timer: ReturnType<typeof setTimeout> | undefined;

function sessionId() {
  try {
    let id = sessionStorage.getItem('rr_sid');
    if (!id) { id = Math.random().toString(36).slice(2) + Date.now().toString(36); sessionStorage.setItem('rr_sid', id); }
    return id;
  } catch { return 'anon'; }
}

function flush() {
  timer = undefined;
  if (!buffer.length) return;
  const body = JSON.stringify({ sessionId: sessionId(), events: buffer.splice(0, 20) });
  try {
    if (navigator.sendBeacon?.('/api/events', new Blob([body], { type: 'application/json' }))) return;
    fetch('/api/events', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {});
  } catch {}
}

export function track(type: TrackType, eventId: string, payload: Record<string, unknown> = {}) {
  buffer.push({ type, eventId, payload });
  if (buffer.length >= 20) flush();
  else timer ??= setTimeout(flush, 1500);
}

if (typeof window !== 'undefined') window.addEventListener('pagehide', flush);
