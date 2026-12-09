'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ImageField } from './ImageField';
import { sectionsToText } from '@/lib/set-edit';
import type { SetSection } from '@/lib/types';

export type AdminSet = {
  id: string; name: string; pricePerGuest: number; description: string; badge: string | null; imageUrl: string | null;
  ctaLabel: string | null; sort: number; active: boolean; sections: SetSection[]; used: number;
};

type Form = { name: string; pricePerGuest: string; description: string; badge: string; imageUrl: string; ctaLabel: string; sort: string; sections: string };
const toForm = (s: AdminSet): Form => ({
  name: s.name, pricePerGuest: String(s.pricePerGuest), description: s.description, badge: s.badge ?? '', imageUrl: s.imageUrl ?? '',
  ctaLabel: s.ctaLabel ?? '', sort: String(s.sort), sections: sectionsToText(s.sections),
});
const EMPTY: Form = { name: '', pricePerGuest: '', description: '', badge: '', imageUrl: '', ctaLabel: '', sort: '0', sections: '' };

async function call(action: string, id: string | undefined, data?: Form) {
  const res = await fetch('/api/admin/sets', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, id, data }) });
  const j = await res.json().catch(() => ({}));
  return res.ok ? { ok: true as const } : { ok: false as const, error: (j.error as string) ?? 'Ошибка' };
}

function SetEditor({ set, onDone }: { set?: AdminSet; onDone?: () => void }) {
  const router = useRouter();
  const [f, setF] = useState<Form>(set ? toForm(set) : EMPTY);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const base = set ? toForm(set) : EMPTY;
  const dirty = (Object.keys(f) as (keyof Form)[]).some((k) => f[k] !== base[k]);

  async function run(action: string, confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true); setMsg(null);
    const r = await call(action, set?.id, f);
    setBusy(false);
    if (!r.ok) return setMsg({ ok: false, text: r.error });
    if (!set) setF(EMPTY);
    setMsg({ ok: true, text: action === 'delete' ? 'Удалено' : 'Сохранено' });
    router.refresh();
    onDone?.();
  }
  const bind = (k: keyof Form) => ({ value: f[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value }) });

  return (
    <div className="panel set-ed" style={set && !set.active ? { opacity: 0.75 } : undefined}>
      <div className="set-ed-grid">
        <ImageField value={f.imageUrl} onChange={(u) => setF({ ...f, imageUrl: u })} label="Фото тарифа" ratio="16 / 9" />
        <div style={{ display: 'grid', gap: 8 }}>
          <label className="field-label">Название<input className="input" {...bind('name')} /></label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 80px', gap: 8 }}>
            <label className="field-label">Цена за гостя, ₸<input className="input" inputMode="numeric" {...bind('pricePerGuest')} /></label>
            <label className="field-label">Метка (например «Хит»)<input className="input" {...bind('badge')} /></label>
            <label className="field-label">Порядок<input className="input" inputMode="numeric" {...bind('sort')} /></label>
          </div>
          <label className="field-label">Текст кнопки (пусто = «Выбрать это меню»)<input className="input" {...bind('ctaLabel')} /></label>
        </div>
      </div>
      <label className="field-label">Описание<textarea className="input" rows={2} {...bind('description')} /></label>
      <label className="field-label">Что входит. Раздел: заголовок и строки под ним; между разделами пустая строка
        <textarea className="input" rows={8} {...bind('sections')} placeholder={'Холодные закуски\nАссорти мясное\nСалат Цезарь\n\nГорячее\nБешбармак'} />
      </label>
      <div className="btn-row" style={{ alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        {set ? (
          <>
            <button className="btn btn-sm" disabled={!dirty || busy} onClick={() => run('update')}>{busy ? '…' : 'Сохранить'}</button>
            {set.active
              ? <button className="btn btn-chip btn-sm" disabled={busy} onClick={() => run('archive', 'Убрать тариф с сайта? В старых заявках он сохранится.')}>В архив</button>
              : <button className="btn btn-chip btn-sm" disabled={busy} onClick={() => run('restore')}>Вернуть на сайт</button>}
            <button className="btn btn-chip btn-sm" disabled={busy} onClick={() => run('delete', `Удалить тариф «${set.name}» насовсем?`)}>Удалить</button>
            <span className="muted small">{set.active ? 'На сайте' : 'В архиве'}{set.used ? ` · в заявках: ${set.used}` : ''}</span>
          </>
        ) : (
          <button className="btn btn-sm" disabled={!dirty || busy} onClick={() => run('create')}>{busy ? '…' : 'Добавить тариф'}</button>
        )}
        {msg && <span className={msg.ok ? 'muted small' : 'err'} role={msg.ok ? undefined : 'alert'}>{msg.text}</span>}
      </div>
    </div>
  );
}

/** Тарифы меню: правка, фото, архив, удаление и добавление нового. */
export function SetsAdmin({ sets }: { sets: AdminSet[] }) {
  const [adding, setAdding] = useState(false);
  return (
    <div style={{ display: 'grid', gap: 14 }}>
      {sets.map((s) => <SetEditor key={s.id + ':' + s.imageUrl + ':' + s.name} set={s} />)}
      {adding
        ? <SetEditor onDone={() => setAdding(false)} />
        : <div><button className="btn btn-chip btn-sm" onClick={() => setAdding(true)}>+ Новый тариф</button></div>}
    </div>
  );
}
