'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ImageField } from './ImageField';

async function call(kind: string, action: string, id?: string, data?: unknown) {
  const res = await fetch('/api/admin/items', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind, action, id, data }) });
  const j = await res.json().catch(() => ({}));
  return res.ok ? { ok: true as const } : { ok: false as const, error: (j.error as string) ?? 'Ошибка' };
}

/** Общая обвязка карточки: выполнить действие, показать результат, обновить страницу. */
function useRunner(kind: string, id: string | undefined, onDone?: () => void) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  async function run(action: string, data?: unknown, confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return false;
    setBusy(true); setMsg(null);
    const r = await call(kind, action, id, data);
    setBusy(false);
    if (!r.ok) { setMsg({ ok: false, text: r.error }); return false; }
    setMsg({ ok: true, text: action === 'delete' ? 'Удалено' : 'Сохранено' });
    router.refresh();
    onDone?.();
    return true;
  }
  return { busy, msg, run };
}

const Msg = ({ m }: { m: { ok: boolean; text: string } | null }) =>
  m ? <span className={m.ok ? 'muted small' : 'err'} role={m.ok ? undefined : 'alert'}>{m.text}</span> : null;

// ── Услуги и допы ───────────────────────────────────────────────────────────
export type AdminAddon = { id: string; name: string; price: number; mode: string; note: string | null; imageUrl: string | null; sort: number; active: boolean; used: number };
type AF = { name: string; price: string; mode: string; note: string; imageUrl: string; sort: string };
const aForm = (a: AdminAddon): AF => ({ name: a.name, price: String(a.price), mode: a.mode, note: a.note ?? '', imageUrl: a.imageUrl ?? '', sort: String(a.sort) });
const A_EMPTY: AF = { name: '', price: '', mode: 'fixed', note: '', imageUrl: '', sort: '0' };
const MODES: [string, string][] = [['fixed', 'В расчёт'], ['from', 'От N (индивидуально)'], ['request', 'По запросу']];

function AddonCard({ a, onDone }: { a?: AdminAddon; onDone?: () => void }) {
  const [f, setF] = useState<AF>(a ? aForm(a) : A_EMPTY);
  const { busy, msg, run } = useRunner('addon', a?.id, onDone);
  const dirty = JSON.stringify(f) !== JSON.stringify(a ? aForm(a) : A_EMPTY);
  const bind = (k: keyof AF) => ({ value: f[k], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value }) });
  return (
    <div id={a ? `addon-${a.id}` : undefined} className="panel set-ed" style={a && !a.active ? { opacity: 0.75 } : undefined}>
      <div className="set-ed-grid">
        <ImageField value={f.imageUrl} onChange={(u) => setF({ ...f, imageUrl: u })} label="Фото" ratio="4 / 3" />
        <div style={{ display: 'grid', gap: 8 }}>
          <label className="field-label">Название<input className="input" {...bind('name')} /></label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 80px', gap: 8 }}>
            <label className="field-label">Цена, ₸<input className="input" inputMode="numeric" {...bind('price')} /></label>
            <label className="field-label">Вид
              <select className="input" value={f.mode} onChange={(e) => setF({ ...f, mode: e.target.value })}>{MODES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            </label>
            <label className="field-label">Порядок<input className="input" inputMode="numeric" {...bind('sort')} /></label>
          </div>
          <label className="field-label">Пояснение под названием<input className="input" {...bind('note')} /></label>
        </div>
      </div>
      <div className="btn-row" style={{ alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        {a ? (
          <>
            <button className="btn btn-sm" disabled={!dirty || busy} onClick={() => run('update', f)}>{busy ? '…' : 'Сохранить'}</button>
            {a.active
              ? <button className="btn btn-chip btn-sm" disabled={busy} onClick={() => run('archive', undefined, 'Убрать услугу с сайта? В старых заявках она сохранится.')}>В архив</button>
              : <button className="btn btn-chip btn-sm" disabled={busy} onClick={() => run('restore')}>Вернуть на сайт</button>}
            <button className="btn btn-chip btn-sm" disabled={busy} onClick={() => run('delete', undefined, `Удалить «${a.name}» насовсем?`)}>Удалить</button>
            <span className="muted small">{a.active ? 'На сайте' : 'В архиве'}{a.used ? ` · в заявках: ${a.used}` : ''}</span>
          </>
        ) : <button className="btn btn-sm" disabled={!dirty || busy} onClick={async () => { if (await run('create', f)) setF(A_EMPTY); }}>{busy ? '…' : 'Добавить услугу'}</button>}
        <Msg m={msg} />
      </div>
    </div>
  );
}

export function AddonsAdmin({ addons }: { addons: AdminAddon[] }) {
  const [adding, setAdding] = useState(false);
  return (
    <div style={{ display: 'grid', gap: 14 }}>
      {addons.map((a) => <AddonCard key={a.id + ':' + a.imageUrl + ':' + a.name} a={a} />)}
      {adding ? <AddonCard onDone={() => setAdding(false)} /> : <div><button className="btn btn-chip btn-sm" onClick={() => setAdding(true)}>+ Новая услуга</button></div>}
    </div>
  );
}

// ── Блюда и категории ───────────────────────────────────────────────────────
export type AdminDish = { id: string; categoryId: string; name: string; note: string; pricePerTable: number; popular: boolean; imageUrl: string | null; active: boolean; used: number };
export type AdminCategory = { id: string; name: string; sort: number; dishes: AdminDish[] };
type DF = { name: string; categoryId: string; pricePerTable: string; note: string; popular: boolean; imageUrl: string };
const dForm = (d: AdminDish): DF => ({ name: d.name, categoryId: d.categoryId, pricePerTable: String(d.pricePerTable), note: d.note, popular: d.popular, imageUrl: d.imageUrl ?? '' });

function DishCard({ d, categoryId, cats, onDone }: { d?: AdminDish; categoryId: string; cats: { id: string; name: string }[]; onDone?: () => void }) {
  const empty: DF = { name: '', categoryId, pricePerTable: '', note: 'на стол', popular: false, imageUrl: '' };
  const [f, setF] = useState<DF>(d ? dForm(d) : empty);
  const { busy, msg, run } = useRunner('dish', d?.id, onDone);
  const dirty = JSON.stringify(f) !== JSON.stringify(d ? dForm(d) : empty);
  return (
    <div id={d ? `dish-${d.id}` : undefined} className="panel set-ed" style={d && !d.active ? { opacity: 0.75 } : undefined}>
      <div className="set-ed-grid">
        <ImageField value={f.imageUrl} onChange={(u) => setF({ ...f, imageUrl: u })} label="Фото блюда" ratio="4 / 3" />
        <div style={{ display: 'grid', gap: 8 }}>
          <label className="field-label">Название<input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
            <label className="field-label">Цена за стол, ₸<input className="input" inputMode="numeric" value={f.pricePerTable} onChange={(e) => setF({ ...f, pricePerTable: e.target.value })} /></label>
            <label className="field-label">Пометка<input className="input" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></label>
            <label className="field-label">Категория
              <select className="input" value={f.categoryId} onChange={(e) => setF({ ...f, categoryId: e.target.value })}>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
            </label>
          </div>
          <label className="small" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input type="checkbox" checked={f.popular} onChange={(e) => setF({ ...f, popular: e.target.checked })} /> Популярное (показывать в рекомендациях)
          </label>
        </div>
      </div>
      <div className="btn-row" style={{ alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        {d ? (
          <>
            <button className="btn btn-sm" disabled={!dirty || busy} onClick={() => run('update', { ...f, active: d.active })}>{busy ? '…' : 'Сохранить'}</button>
            {d.active
              ? <button className="btn btn-chip btn-sm" disabled={busy} onClick={() => run('archive', undefined, 'Убрать блюдо с сайта?')}>В архив</button>
              : <button className="btn btn-chip btn-sm" disabled={busy} onClick={() => run('restore')}>Вернуть на сайт</button>}
            <button className="btn btn-chip btn-sm" disabled={busy} onClick={() => run('delete', undefined, `Удалить «${d.name}» насовсем?`)}>Удалить</button>
            <span className="muted small">{d.active ? 'На сайте' : 'В архиве'}{d.used ? ` · в заявках: ${d.used}` : ''}</span>
          </>
        ) : <button className="btn btn-sm" disabled={!dirty || busy} onClick={async () => { if (await run('create', f)) setF(empty); }}>{busy ? '…' : 'Добавить блюдо'}</button>}
        <Msg m={msg} />
      </div>
    </div>
  );
}

function CategoryHead({ c }: { c: AdminCategory }) {
  const [name, setName] = useState(c.name);
  const { busy, msg, run } = useRunner('category', c.id);
  return (
    <div className="btn-row" style={{ gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
      <input className="input" style={{ maxWidth: 260, fontWeight: 700 }} aria-label="Название категории" value={name} onChange={(e) => setName(e.target.value)} />
      <button className="btn btn-chip btn-sm" disabled={busy || name === c.name} onClick={() => run('update', { name, sort: c.sort })}>Переименовать</button>
      <button className="btn btn-chip btn-sm" disabled={busy} onClick={() => run('delete', undefined, `Удалить категорию «${c.name}»?`)}>Удалить категорию</button>
      <Msg m={msg} />
    </div>
  );
}

function NewCategory() {
  const [name, setName] = useState('');
  const { busy, msg, run } = useRunner('category', undefined);
  return (
    <div className="btn-row" style={{ gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
      <input className="input" style={{ maxWidth: 260 }} placeholder="Новая категория" value={name} onChange={(e) => setName(e.target.value)} />
      <button className="btn btn-chip btn-sm" disabled={busy || !name.trim()} onClick={async () => { if (await run('create', { name })) setName(''); }}>+ Категория</button>
      <Msg m={msg} />
    </div>
  );
}

export function DishesAdmin({ cats }: { cats: AdminCategory[] }) {
  const [adding, setAdding] = useState<string | null>(null);
  const list = cats.map((c) => ({ id: c.id, name: c.name }));
  return (
    <div style={{ display: 'grid', gap: 18 }}>
      {cats.map((c) => (
        <details key={c.id} open={cats.length === 1}>
          <summary><b>{c.name}</b> <span className="muted small">({c.dishes.length})</span></summary>
          <div style={{ display: 'grid', gap: 12, marginTop: 10 }}>
            <CategoryHead c={c} />
            {c.dishes.map((d) => <DishCard key={d.id + ':' + d.imageUrl + ':' + d.name + ':' + d.categoryId} d={d} categoryId={c.id} cats={list} />)}
            {adding === c.id
              ? <DishCard categoryId={c.id} cats={list} onDone={() => setAdding(null)} />
              : <div><button className="btn btn-chip btn-sm" onClick={() => setAdding(c.id)}>+ Блюдо в «{c.name}»</button></div>}
          </div>
        </details>
      ))}
      <NewCategory />
    </div>
  );
}
