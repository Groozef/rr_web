'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ImageField } from './ImageField';
import { Board, type Tile } from './Board';
import { secFromForm, secToForm, type SecForm } from '@/lib/set-edit';
import type { SetSection } from '@/lib/types';

export type AdminSet = {
  id: string; name: string; pricePerGuest: number; description: string; badge: string | null; imageUrl: string | null;
  ctaLabel: string | null; sort: number; active: boolean; sections: SetSection[]; used: number;
};

type Form = { name: string; pricePerGuest: string; description: string; badge: string; imageUrl: string; ctaLabel: string; sort: string; sections: SecForm[] };

const toForm = (s: AdminSet): Form => ({
  name: s.name, pricePerGuest: String(s.pricePerGuest), description: s.description, badge: s.badge ?? '', imageUrl: s.imageUrl ?? '',
  ctaLabel: s.ctaLabel ?? '', sort: String(s.sort), sections: s.sections.map(secToForm),
});
const EMPTY: Form = { name: '', pricePerGuest: '', description: '', badge: '', imageUrl: '', ctaLabel: '', sort: '0', sections: [] };
const NEW_SEC: SecForm = { title: '', lines: '', pick: '', options: '', other: false };

async function call(action: string, id: string | undefined, f?: Form) {
  const data = f && { ...f, sections: f.sections.map(secFromForm) };
  const res = await fetch('/api/admin/sets', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, id, data }) });
  const j = await res.json().catch(() => ({}));
  return res.ok ? { ok: true as const } : { ok: false as const, error: (j.error as string) ?? 'Ошибка' };
}

function SectionEditor({ s, onChange, onMove, onRemove, first, last }: { s: SecForm; onChange: (s: SecForm) => void; onMove: (d: -1 | 1) => void; onRemove: () => void; first: boolean; last: boolean }) {
  return (
    <div className="sec-ed">
      <div className="btn-row" style={{ gap: 6, alignItems: 'end' }}>
        <label className="field-label" style={{ flex: 1 }}>Раздел (например, «Холодные закуски»)
          <input className="input" value={s.title} onChange={(e) => onChange({ ...s, title: e.target.value })} />
        </label>
        <button type="button" className="btn btn-chip btn-sm" disabled={first} onClick={() => onMove(-1)} aria-label="Выше">↑</button>
        <button type="button" className="btn btn-chip btn-sm" disabled={last} onClick={() => onMove(1)} aria-label="Ниже">↓</button>
        <button type="button" className="btn btn-chip btn-sm" onClick={onRemove}>Удалить раздел</button>
      </div>
      <label className="field-label">Что входит (по одному блюду в строке)
        <textarea className="input" rows={3} value={s.lines} onChange={(e) => onChange({ ...s, lines: e.target.value })} />
      </label>
      <div style={{ display: 'grid', gridTemplateColumns: '150px 1fr', gap: 10 }}>
        <label className="field-label">Клиент выбирает, шт.
          <input className="input" inputMode="numeric" placeholder="0 = не выбирает" value={s.pick} onChange={(e) => onChange({ ...s, pick: e.target.value })} />
        </label>
        <label className="field-label">Варианты на выбор (по одному в строке)
          <textarea className="input" rows={3} value={s.options} onChange={(e) => onChange({ ...s, options: e.target.value })} />
        </label>
      </div>
      <label className="small" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <input type="checkbox" checked={s.other} onChange={(e) => onChange({ ...s, other: e.target.checked })} /> Можно написать своё блюдо
      </label>
    </div>
  );
}

const money = (n: number) => n.toLocaleString('ru-RU').replace(/\u00a0/g, ' ') + ' ₸';

function SetEditor({ set, onDone }: { set?: AdminSet; onDone?: () => void }) {
  const router = useRouter();
  const [f, setF] = useState<Form>(set ? toForm(set) : EMPTY);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const base = JSON.stringify(set ? toForm(set) : EMPTY);
  const dirty = JSON.stringify(f) !== base;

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
  const bind = (k: Exclude<keyof Form, 'sections'>) => ({ value: f[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value }) });
  const setSec = (i: number, s: SecForm) => setF({ ...f, sections: f.sections.map((x, j) => (j === i ? s : x)) });
  const moveSec = (i: number, d: -1 | 1) => {
    const a = [...f.sections]; [a[i], a[i + d]] = [a[i + d], a[i]]; setF({ ...f, sections: a });
  };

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

      <details open={!set}>
        <summary><b>Состав меню и выбор блюд клиентом</b> <span className="muted small">({f.sections.length} разделов)</span></summary>
        <p className="muted small">Это то, что видит клиент в анкете: «Что входит» и, если задано число, какие блюда выбрать из вариантов.</p>
        <div style={{ display: 'grid', gap: 10 }}>
          {f.sections.map((s, i) => (
            <SectionEditor key={i} s={s} first={i === 0} last={i === f.sections.length - 1}
              onChange={(x) => setSec(i, x)} onMove={(d) => moveSec(i, d)} onRemove={() => setF({ ...f, sections: f.sections.filter((_, j) => j !== i) })} />
          ))}
          <div><button type="button" className="btn btn-chip btn-sm" onClick={() => setF({ ...f, sections: [...f.sections, NEW_SEC] })}>+ Раздел</button></div>
        </div>
      </details>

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

/** Тарифы меню: правка, фото, состав и выбор блюд, архив, удаление и добавление нового. */
export function SetsAdmin({ sets }: { sets: AdminSet[] }) {
  const tiles: Tile[] = sets.map((s) => ({
    id: s.id, title: s.name, sub: s.description, price: money(s.pricePerGuest) + ' / гость', img: s.imageUrl, badge: s.badge,
    active: s.active, used: s.used, hay: [s.name, s.description, s.badge ?? '', String(s.pricePerGuest)].join(' '),
  }));
  return (
    <Board tiles={tiles} anchor="set" addLabel="Новый тариф"
      renderEditor={(id, close) => {
        const s = id ? sets.find((x) => x.id === id) : undefined;
        return s ? <SetEditor key={s.id + ':' + s.imageUrl + ':' + s.name} set={s} onDone={close} /> : <SetEditor onDone={close} />;
      }} />
  );
}

