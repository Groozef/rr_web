'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ImageField } from './ImageField';
import { Board, type Tile } from './Board';

export type AdminHall = { id: string; name: string; capacity: number | null; note: string | null; imageUrl: string | null; sort: number };

function HallForm({ h, onDone }: { h: AdminHall; onDone: () => void }) {
  const router = useRouter();
  const [f, setF] = useState({ name: h.name, capacity: h.capacity == null ? '' : String(h.capacity), note: h.note ?? '', imageUrl: h.imageUrl ?? '', sort: String(h.sort) });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  async function save() {
    setBusy(true); setErr('');
    const res = await fetch('/api/admin/halls', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: h.id, data: f }) });
    setBusy(false);
    if (!res.ok) return setErr((await res.json().catch(() => ({}))).error ?? 'Ошибка');
    router.refresh(); onDone();
  }
  return (
    <div className="set-ed">
      <div className="set-ed-grid">
        <ImageField value={f.imageUrl} onChange={(u) => setF({ ...f, imageUrl: u })} label="Фото зала" ratio="4 / 3" />
        <div style={{ display: 'grid', gap: 8 }}>
          <label className="field-label">Название<input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 80px', gap: 8 }}>
            <label className="field-label">Подпись под названием (например «250–700 гостей»)<input className="input" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></label>
            <label className="field-label">Порядок<input className="input" inputMode="numeric" value={f.sort} onChange={(e) => setF({ ...f, sort: e.target.value })} /></label>
          </div>
          <label className="field-label">Вместимость, гостей (влияет на подбор зала в расчёте; у бара пусто)<input className="input" inputMode="numeric" value={f.capacity} onChange={(e) => setF({ ...f, capacity: e.target.value })} /></label>
        </div>
      </div>
      <div className="btn-row" style={{ gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <button className="btn btn-sm" disabled={busy || !f.name.trim()} onClick={save}>{busy ? '…' : 'Сохранить'}</button>
        <span className="muted small">Залы не добавляются и не удаляются: от них зависят расчёт и заявки.</span>
        {err && <span className="err" role="alert">{err}</span>}
      </div>
    </div>
  );
}

export function HallsAdmin({ halls }: { halls: AdminHall[] }) {
  const tiles: Tile[] = halls.map((h) => ({
    id: h.id, title: h.name, sub: h.note ?? '', price: h.capacity ? `до ${h.capacity} гостей` : '', img: h.imageUrl, active: true, used: 0,
    hay: [h.name, h.note ?? ''].join(' '),
  }));
  return (
    <Board tiles={tiles} anchor="hall" addLabel="" noStatus noAdd
      renderEditor={(id, close) => { const h = halls.find((x) => x.id === id); return h ? <HallForm key={h.id + h.imageUrl + h.name} h={h} onDone={close} /> : null; }} />
  );
}
