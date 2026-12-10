'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Board, type Tile } from './Board';

export type RItem = { id: string; groupId: string; name: string; price: number; unit: string };
export type RGroup = { id: string; section: 'kitchen' | 'bar'; name: string; items: RItem[] };

const SEC: Record<string, string> = { kitchen: 'Кухня', bar: 'Бар' };
const money = (n: number) => n.toLocaleString('ru-RU').replace(/ /g, ' ') + ' ₸';

function useCall() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  async function call(kind: string, action: string, id: string | undefined, data: unknown, confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return false;
    setBusy(true); setErr('');
    const res = await fetch('/api/admin/resto', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind, action, id, data }) });
    setBusy(false);
    if (!res.ok) { setErr((await res.json().catch(() => ({}))).error ?? 'Ошибка'); return false; }
    router.refresh();
    return true;
  }
  return { busy, err, call };
}

function ItemForm({ item, groups, defaultGroup, onDone }: { item?: RItem; groups: RGroup[]; defaultGroup: string; onDone: () => void }) {
  const [f, setF] = useState({ name: item?.name ?? '', price: String(item?.price ?? ''), unit: item?.unit ?? 'порц', groupId: item?.groupId ?? defaultGroup });
  const { busy, err, call } = useCall();
  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <label className="field-label">Название<input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <label className="field-label">Цена, ₸<input className="input" inputMode="numeric" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} /></label>
        <label className="field-label">Единица (порц, 100 г, бут…)<input className="input" value={f.unit} onChange={(e) => setF({ ...f, unit: e.target.value })} /></label>
      </div>
      <label className="field-label">Группа
        <select className="input" value={f.groupId} onChange={(e) => setF({ ...f, groupId: e.target.value })}>
          {groups.map((g) => <option key={g.id} value={g.id}>{SEC[g.section]} · {g.name}</option>)}
        </select>
      </label>
      <div className="btn-row" style={{ gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <button className="btn btn-sm" disabled={busy || !f.name.trim()} onClick={async () => { if (await call('item', item ? 'update' : 'create', item?.id, f)) onDone(); }}>{item ? 'Сохранить' : 'Добавить позицию'}</button>
        {item && <button className="btn btn-chip btn-sm" disabled={busy} onClick={async () => { if (await call('item', 'delete', item.id, undefined, `Удалить «${item.name}»?`)) onDone(); }}>Удалить</button>}
        {err && <span className="err" role="alert">{err}</span>}
      </div>
    </div>
  );
}

function GroupRow({ g }: { g: RGroup }) {
  const [name, setName] = useState(g.name);
  const { busy, err, call } = useCall();
  return (
    <div className="btn-row" style={{ gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
      <span className="muted small" style={{ width: 52 }}>{SEC[g.section]}</span>
      <input className="input" style={{ maxWidth: 260 }} value={name} onChange={(e) => setName(e.target.value)} aria-label="Название группы" />
      <button className="btn btn-chip btn-sm" disabled={busy || name === g.name || !name.trim()} onClick={() => call('group', 'update', g.id, { name })}>Переименовать</button>
      <button className="btn btn-chip btn-sm" disabled={busy} onClick={() => call('group', 'delete', g.id, undefined, `Удалить группу «${g.name}»?`)}>Удалить</button>
      <span className="muted small">{g.items.length} поз.</span>
      {err && <span className="err" role="alert">{err}</span>}
    </div>
  );
}

function NewGroup() {
  const [name, setName] = useState('');
  const [section, setSection] = useState('kitchen');
  const { busy, err, call } = useCall();
  return (
    <div className="btn-row" style={{ gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
      <select className="input" style={{ maxWidth: 120 }} value={section} onChange={(e) => setSection(e.target.value)} aria-label="Раздел">
        <option value="kitchen">Кухня</option><option value="bar">Бар</option>
      </select>
      <input className="input" style={{ maxWidth: 260 }} placeholder="Новая группа" value={name} onChange={(e) => setName(e.target.value)} />
      <button className="btn btn-chip btn-sm" disabled={busy || !name.trim()} onClick={async () => { if (await call('group', 'create', undefined, { section, name })) setName(''); }}>+ Группа</button>
      {err && <span className="err" role="alert">{err}</span>}
    </div>
  );
}

/** Меню лаундж-бара: позиции карточками, фильтр по группе, поиск; группы редактируются ниже. */
export function RestoAdmin({ groups }: { groups: RGroup[] }) {
  const all = groups.flatMap((g) => g.items.map((i) => ({ i, g })));
  const tiles: Tile[] = all.map(({ i, g }) => ({
    id: i.id, title: i.name, sub: `${SEC[g.section]} · ${g.name}`, price: `${money(i.price)} / ${i.unit}`, active: true, used: 0,
    group: g.id, hay: [i.name, g.name, SEC[g.section], String(i.price)].join(' '),
  }));
  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <Board tiles={tiles} anchor="mi" addLabel="Новая позиция" groups={groups.map((g) => ({ id: g.id, name: `${SEC[g.section]} · ${g.name}` }))} groupLabel="Все группы" noStatus
        renderEditor={(id, close) => {
          const hit = id ? all.find((x) => x.i.id === id)?.i : undefined;
          return <ItemForm key={hit?.id ?? 'new'} item={hit} groups={groups} defaultGroup={groups[0]?.id ?? ''} onDone={close} />;
        }} />
      <details>
        <summary><b>Группы меню</b> <span className="muted small">({groups.length}): переименовать, удалить, добавить</span></summary>
        <div style={{ display: 'grid', gap: 10, marginTop: 10 }}>
          {groups.map((g) => <GroupRow key={g.id + g.name} g={g} />)}
          <NewGroup />
        </div>
      </details>
    </div>
  );
}
