'use client';

import { useEffect, useMemo, useState } from 'react';
import { looseMatch } from '@/lib/search';

export type Tile = {
  id: string; title: string; sub?: string; price?: string; img?: string | null; badge?: string | null;
  active: boolean; used: number; group?: string; hay: string;
};

type Status = 'all' | 'on' | 'archive' | 'used';

/**
 * Доска каталога: карточки колонками, как на сайте. Сверху умный поиск и фильтры.
 * Клик по карточке открывает форму правки в окне поверх страницы, «+» открывает пустую форму.
 */
export function Board({ tiles, anchor, addLabel, groups, groupLabel = 'Все категории', noStatus, noAdd, renderEditor }: {
  tiles: Tile[];
  anchor: string; // префикс якоря: set / addon / dish
  addLabel: string;
  groups?: { id: string; name: string }[];
  groupLabel?: string;
  noStatus?: boolean;
  noAdd?: boolean;
  renderEditor: (id: string | null, close: () => void) => React.ReactNode;
}) {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<Status>('all');
  const [group, setGroup] = useState('');
  const [open, setOpen] = useState<string | 'new' | null>(null);

  // ссылка с сайта вида /admin/catalog#set-xxx открывает нужную карточку сразу
  useEffect(() => {
    const h = window.location.hash.slice(1);
    if (h.startsWith(anchor + '-')) {
      const id = h.slice(anchor.length + 1);
      if (tiles.some((t) => t.id === id)) setOpen(id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(null); };
    window.addEventListener('keydown', k);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [open]);

  const counts = useMemo(() => ({
    all: tiles.length, on: tiles.filter((t) => t.active).length,
    archive: tiles.filter((t) => !t.active).length, used: tiles.filter((t) => t.used > 0).length,
  }), [tiles]);
  const shown = tiles.filter((t) =>
    (status === 'all' || (status === 'on' && t.active) || (status === 'archive' && !t.active) || (status === 'used' && t.used > 0)) &&
    (!group || t.group === group) && (!q.trim() || looseMatch(t.hay, q)));

  const FILTERS: [Status, string][] = [['all', 'Все'], ['on', 'На сайте'], ['archive', 'Архив'], ['used', 'В заявках']];
  const close = () => setOpen(null);

  return (
    <div className="board">
      <div className="board-bar">
        <input className="input board-search" type="search" placeholder="Поиск: можно русскими буквами и с опечатками" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Поиск" />
        {groups && groups.length > 1 && (
          <select className="input board-group" value={group} onChange={(e) => setGroup(e.target.value)} aria-label="Категория">
            <option value="">{groupLabel}</option>
            {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        )}
        {!noAdd && <button className="btn btn-sm" onClick={() => setOpen('new')}>+ {addLabel}</button>}
      </div>
      {!noStatus && <div className="chips">
        {FILTERS.map(([k, l]) => <button key={k} type="button" className="chip" aria-pressed={status === k} onClick={() => setStatus(k)}>{l} · {counts[k]}</button>)}
      </div>}

      {shown.length === 0
        ? <p className="muted">Ничего не найдено. Сбросьте поиск или фильтр.</p>
        : (
          <div className="board-grid">
            {shown.map((t) => (
              <button key={t.id} type="button" id={`${anchor}-${t.id}`} className={`board-card${t.active ? '' : ' off'}`} onClick={() => setOpen(t.id)}>
                <span className="board-photo">{t.img ? <img src={t.img} alt="" loading="lazy" /> : <span className="muted small">нет фото</span>}</span>
                <span className="board-body">
                  <span className="board-title">{t.title}{t.badge ? <i className="board-badge">{t.badge}</i> : null}</span>
                  {t.sub ? <span className="muted small board-sub">{t.sub}</span> : null}
                  <span className="board-foot">
                    <b>{t.price}</b>
                    <span className="muted small">{t.active ? 'На сайте' : 'В архиве'}{t.used ? ` · в заявках: ${t.used}` : ''}</span>
                  </span>
                  <span className="board-edit">✎ Изменить</span>
                </span>
              </button>
            ))}
          </div>
        )}

      {open && (
        <div className="modal-back" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
          <div className="modal-box" role="dialog" aria-modal="true">
            <div className="row-between" style={{ marginBottom: 10 }}>
              <b>{open === 'new' ? addLabel : tiles.find((t) => t.id === open)?.title}</b>
              <button type="button" className="btn btn-chip btn-sm" onClick={close}>Закрыть ✕</button>
            </div>
            {renderEditor(open === 'new' ? null : open, close)}
          </div>
        </div>
      )}
    </div>
  );
}
