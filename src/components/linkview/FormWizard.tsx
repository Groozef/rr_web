'use client';

// Анкета банкета: блочная форма. Клиент заполняет её по временной ссылке от менеджера (mode=client),
// менеджер заполняет за клиента на консультации (mode=admin). Изменения сохраняются в заявку.
import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Logo } from '@/components/Chrome';
import { ViaChips } from '@/components/PhoneField';
import { StepDishes, StepEvent, StepExtras, StepMenu, StepperBar } from '@/components/booking/Steps';
import { T, useCatalog, useData, useEventName, useTr } from '@/components/ctx';
import { MAX_NOTES, picksSummary } from '@/lib/picks';
import { VIA, type Via } from '@/lib/phone';
import { calc, fmt } from '@/lib/pricing';
import type { Selection } from '@/lib/types';

const TITLES = ['Мероприятие и гости', 'Меню', 'Блюда', 'Дополнительно', 'Отправить'];

type Props = {
  mode: 'client' | 'admin';
  linkId?: string;
  leadId?: string;
  initial: Selection;
  contact: { name: string; phone: string };
  via: string;
  locked?: boolean;
  expiresAt?: string;
};

export function FormWizard({ mode, linkId, leadId, initial, contact, via: initialVia, locked, expiresAt }: Props) {
  const cat = useCatalog();
  const tr = useTr();
  const d = useData();
  const evName = useEventName();
  const [sel, setSel] = useState<Selection>(initial);
  const [via, setVia] = useState<Via[]>(() => initialVia.split(',').filter((x): x is Via => (VIA as readonly string[]).includes(x)));
  const [step, setStep] = useState(0);
  const [seen, setSeen] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const top = useRef<HTMLDivElement>(null);

  const r = useMemo(() => calc(cat, sel), [cat, sel]);
  const update = (patch: Partial<Selection>) => { setSaved(false); setSel((s) => ({ ...s, ...patch })); };
  const go = (i: number) => {
    const n = Math.max(0, Math.min(TITLES.length - 1, i));
    setStep(n); setSeen((s) => Math.max(s, n));
    requestAnimationFrame(() => top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const lines = picksSummary(r.set, sel);
  const status = [
    sel.ev ? `${evName(cat.events.find((e) => e.id === sel.ev)!)} · ${sel.guests}` : tr('не выбрано'),
    r.set ? `${r.set.name}` : '',
    lines.length ? `${lines.length}` : tr('по желанию'),
    r.lines.length ? tr('услуг: {n}', { n: r.lines.length }) : tr('по желанию'),
    fmt(r.total),
  ];

  async function submit() {
    setError('');
    if (!sel.ev) { go(0); return setError('Выберите мероприятие'); }
    setBusy(true);
    try {
      const url = mode === 'admin' ? `/api/admin/leads/${leadId}/form` : '/api/form/submit';
      const res = await fetch(url, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ linkId, selection: sel, contactVia: via.join(',') }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? 'Не удалось сохранить');
      setSaved(true);
    } catch (e) {
      setError(e instanceof TypeError ? 'Нет связи с сервером. Проверьте интернет и нажмите ещё раз.' : e instanceof Error ? e.message : 'Не удалось сохранить');
    } finally { setBusy(false); }
  }

  const api = { sel, r, update };
  const expires = expiresAt ? new Date(expiresAt).toLocaleString('ru-RU', { dateStyle: 'long', timeStyle: 'short' }) : '';

  return (
    <main className="wrap k-main" style={{ paddingTop: 24 }}>
      <div className="k-left">
        <Logo />
        <div ref={top} className="wz-top" />
        <section className="panel wz-head">
          <h1>{mode === 'admin' ? `Анкета за клиента: ${contact.name}` : `Анкета банкета, ${contact.name}`}</h1>
          <p className="muted small">
            {mode === 'admin'
              ? 'Заполните вместе с клиентом на консультации. Всё сохранится в заявку, из неё же соберётся договор.'
              : <>Выберите, что хотите видеть на банкете. Блюда, дату и условия менеджер уточнит с вами. Ссылка работает на этом устройстве{expires ? ` до ${expires}` : ''}, анкету можно править до подтверждения заявки.</>}
          </p>
          <StepperBar titles={TITLES} status={status} step={step} seen={seen} go={go} />
        </section>

        <section className="panel wz-body" aria-live="polite">
          {locked ? (
            <div className="wz-done"><b>Анкета закрыта</b><span>Менеджер уже подтвердил заявку. Если нужно что-то изменить, напишите менеджеру.</span></div>
          ) : (
            <>
              <div key={step} className="wz-fade">
                {step === 0 && <StepEvent {...api} />}
                {step === 1 && <StepMenu {...api} />}
                {step === 2 && <StepDishes {...api} />}
                {step === 3 && <StepExtras {...api} />}
                {step === 4 && (
                  <>
                    <div className="wz-note">{mode === 'admin' ? 'Проверьте и сохраните. Клиент видит то же самое в своей анкете.' : 'Проверьте и отправьте менеджеру. Окончательные блюда, дату и условия согласуем на консультации.'}</div>
                    <ul className="adm-facts">
                      <li><span>Клиент</span><b>{contact.name} · {contact.phone}</b></li>
                      <li><span>Мероприятие</span><b>{sel.ev ? evName(cat.events.find((e) => e.id === sel.ev)!) : '—'}{sel.ev === 'other' && sel.evNote ? ` (${sel.evNote})` : ''}</b></li>
                      <li><span>Гостей</span><b>{sel.guests} · {r.tables} столов</b></li>
                      <li><span>Зал</span><b>{r.hall ? d(r.hall.name) : '—'}</b></li>
                      <li><span>Меню</span><b>{r.set?.name}</b></li>
                      {lines.map((l) => <li key={l}><span>Выбор</span><b>{l}</b></li>)}
                      {r.lines.map((l) => <li key={l.id}><span>Допы</span><b>{d(l.label)} · {fmt(l.price)}</b></li>)}
                      <li><span>Итого ≈</span><b>{fmt(r.total)}</b></li>
                    </ul>
                    <label className="field-label">
                      <span><T ru="Пожелания (необязательно)" /></span>
                      <textarea className="input" rows={3} maxLength={MAX_NOTES} value={sel.notes ?? ''} onChange={(e) => update({ notes: e.target.value })} placeholder={tr('Например: без острого, нужны блюда для детей')} />
                    </label>
                    <ViaChips via={via} onVia={(v) => { setSaved(false); setVia(v); }} />
                    {error && <div className="err" role="alert">{error}</div>}
                    {saved ? (
                      <div role="status" className="wz-done">
                        <b>{mode === 'admin' ? 'Сохранено в заявку ✓' : 'Спасибо! Анкета отправлена ✓'}</b>
                        <span>{mode === 'admin' ? 'Теперь можно создать договор.' : 'Менеджер увидел ваш выбор и свяжется с вами. Пока заявка не подтверждена, анкету можно поправить и отправить снова.'}</span>
                        {mode === 'admin' && <Link className="btn" href={`/admin/leads/${leadId}`}>К заявке</Link>}
                      </div>
                    ) : (
                      <div className="btn-row">
                        <button type="button" className="btn" disabled={busy} onClick={submit}>{busy ? 'Сохраняем…' : mode === 'admin' ? 'Сохранить в заявку' : 'Отправить менеджеру'}</button>
                      </div>
                    )}
                  </>
                )}
              </div>
              <div className="wz-nav">
                <button type="button" className="btn btn-chip" onClick={() => go(step - 1)} disabled={step === 0}>← Назад</button>
                {step < TITLES.length - 1 && <button type="button" className="btn" onClick={() => go(step + 1)}>Далее →</button>}
              </div>
            </>
          )}
        </section>
      </div>

      <aside className="k-aside" aria-label="Расчёт">
        <div className="k" style={{ fontSize: 13, fontWeight: 600 }}>РАСЧЁТ</div>
        <div className="row"><span className="k">Гости</span><b>{sel.guests} · {r.tables} столов</b></div>
        {r.hall && <div className="row"><span className="k">Зал</span><b>{d(r.hall.name)}</b></div>}
        {r.set && <div className="row"><span className="k">Меню</span><b>{r.set.name}</b></div>}
        {r.lines.map((l) => <div className="row" key={l.id}><span className="k">{d(l.label)}</span><b>{fmt(l.price)}</b></div>)}
        <div className="total"><span style={{ fontWeight: 600 }}>Итого ≈</span><b>{fmt(r.total)}</b></div>
        <div className="note">Ориентировочно. Окончательную стоимость и условия подтверждает менеджер.</div>
      </aside>
    </main>
  );
}
