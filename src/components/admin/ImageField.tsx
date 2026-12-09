'use client';

import { useRef, useState } from 'react';

const MAX_SIDE = 1600;

/** Уменьшает фото в браузере до загрузки: телефонные снимки по 5–10 МБ не нужны, а в базе место не бесплатное. */
async function shrink(file: File): Promise<Blob> {
  if (file.size <= 400_000 && /^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * k), h = Math.round(bmp.height * k);
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(bmp, 0, 0, w, h);
  const keepAlpha = file.type === 'image/png';
  return await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('Не удалось обработать фото'))), keepAlpha ? 'image/png' : 'image/jpeg', 0.85));
}

/** Поле «фото»: показывает текущее, даёт выбрать файл и вернуть ссылку на загруженное. */
export function ImageField({ value, onChange, label = 'Фото', ratio = '16 / 9', contain = false }: { value: string; onChange: (url: string) => void; label?: string; ratio?: string; contain?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function pick(f: File | undefined) {
    if (!f) return;
    setBusy(true); setErr('');
    try {
      const blob = await shrink(f);
      const fd = new FormData();
      fd.append('file', blob, f.name);
      const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error ?? 'Не удалось загрузить');
      onChange(j.url);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Не удалось загрузить');
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  }

  return (
    <div className="imgf">
      <div className="imgf-prev" style={{ aspectRatio: ratio }}>
        {value ? <img src={value} alt="" style={{ objectFit: contain ? 'contain' : 'cover' }} /> : <span className="muted small">{label}: нет</span>}
      </div>
      <div className="btn-row" style={{ gap: 8 }}>
        <button type="button" className="btn btn-chip btn-sm" disabled={busy} onClick={() => input.current?.click()}>{busy ? 'Загружаю…' : value ? 'Заменить' : 'Загрузить'}</button>
        {value && <button type="button" className="btn btn-chip btn-sm" disabled={busy} onClick={() => onChange('')}>Убрать</button>}
      </div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => pick(e.target.files?.[0])} />
      {err && <div className="err" role="alert">{err}</div>}
    </div>
  );
}
