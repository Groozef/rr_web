'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

type Field = { key: string; label: string; value: string | number; type: 'text' | 'number' | 'select'; options?: [string, string][]; width?: number };

/** Строка каталога с правкой на месте. Сохраняет одним запросом, показывает ошибку рядом. */
export function CatalogRow({ kind, id, title, fields }: { kind: 'set' | 'addon' | 'dish'; id: string; title: string; fields: Field[] }) {
  const router = useRouter();
  const [vals, setVals] = useState<Record<string, string>>(Object.fromEntries(fields.map((f) => [f.key, String(f.value ?? '')])));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const dirty = fields.some((f) => String(f.value ?? '') !== vals[f.key]);

  async function save() {
    setBusy(true); setMsg(null);
    const res = await fetch('/api/admin/catalog', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind, id, data: vals }) });
    setBusy(false);
    if (!res.ok) return setMsg({ ok: false, text: (await res.json().catch(() => ({}))).error ?? 'Ошибка' });
    setMsg({ ok: true, text: 'Сохранено' });
    router.refresh();
  }

  return (
    <tr>
      <td><b>{title}</b></td>
      {fields.map((f) => (
        <td key={f.key}>
          {f.type === 'select' ? (
            <select className="input" aria-label={f.label} value={vals[f.key]} onChange={(e) => setVals({ ...vals, [f.key]: e.target.value })}>
              {f.options!.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          ) : (
            <input className="input" aria-label={f.label} style={{ width: f.width }} inputMode={f.type === 'number' ? 'numeric' : undefined} value={vals[f.key]} onChange={(e) => setVals({ ...vals, [f.key]: e.target.value })} />
          )}
        </td>
      ))}
      <td>
        <button className="btn btn-sm" disabled={!dirty || busy} onClick={save}>{busy ? '…' : 'Сохранить'}</button>
        {msg && <span className={msg.ok ? 'muted small' : 'err'} role={msg.ok ? undefined : 'alert'} style={{ marginLeft: 8 }}>{msg.text}</span>}
      </td>
    </tr>
  );
}
