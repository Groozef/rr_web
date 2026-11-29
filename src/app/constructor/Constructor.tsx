'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Logo, PaymentMethods, WaIcon } from '@/components/Chrome';
import { T, useCalc, useCatalog, useLang } from '@/components/Providers';
import { calc, clampGuests, fmt, MIN_GUESTS, MAX_GUESTS, TABLE_SIZE } from '@/lib/pricing';
import { waLink } from '@/lib/contact';
import type { Recommendation } from '@/lib/types';

const STEPS: [string, string][] = [
  ['Мероприятие', 'Іс-шара'], ['Гости и дата', 'Қонақтар мен күн'], ['Сет', 'Сет'], ['Блюда и допы', 'Тағамдар мен қосымшалар'], ['Итог', 'Қорытынды'],
];
const FEATURED_DISHES = ['fish', 'cheese', 'lamb', 'kazy', 'steak', 'fruits'];

export function Constructor() {
  const cat = useCatalog();
  const { sel, update, toggleAddon, toggleDish, applyParams, shareUrl } = useCalc();
  const { lang } = useLang();
  const params = useSearchParams();
  const [step, setStep] = useState(1);
  const [recs, setRecs] = useState<Recommendation[]>([]);

  // Параметры ссылки (?event=kyz&set=s27 / ссылка на расчёт) применяем при заходе
  useEffect(() => {
    applyParams(params);
    const st = Number(params.get('step'));
    if (st >= 1 && st <= 5) setStep(st);
    else if (params.has('event')) setStep(2);
    window.scrollTo(0, 0);
  }, [params, applyParams]);

  const r = useMemo(() => calc(cat, sel), [cat, sel]);
  const ev = cat.events.find((e) => e.id === sel.ev);
  const evName = ev ? (lang === 'kk' ? ev.nameKk : ev.name) : '';
  const hall = cat.halls.find((h) => h.id === r.hall);
  const included = new Set(r.set?.dishIds ?? []);

  // Рекомендации из БД (приор + тренды заявок)
  const picked = [...sel.addons, ...sel.dishes].join(',');
  useEffect(() => {
    if (step < 4) return;
    const q = new URLSearchParams({ event: sel.ev, set: sel.set, guests: String(sel.guests), exclude: picked, limit: '3' });
    let alive = true;
    fetch(`/api/recommendations?${q}`).then((x) => x.json()).then((d) => alive && setRecs(d)).catch(() => {});
    return () => { alive = false; };
  }, [step, sel.ev, sel.set, sel.guests, picked]);

  const addRec = (x: Recommendation) => (x.type === 'addon' ? toggleAddon(x.id) : toggleDish(x.id));
  const go = (n: number) => { setStep(Math.min(5, Math.max(1, n))); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  const upsellSet = cat.sets.find((s) => s.pricePerGuest > (r.set?.pricePerGuest ?? 0));
  const summary = [
    `Мероприятие: ${ev?.name}`, `Гостей: ${sel.guests} (${r.tables} столов)`, `Сет: ${r.set?.name}`,
    r.lines.length ? `Добавлено: ${r.lines.map((l) => l.label).join(', ')}` : '', `Итого ≈ ${fmt(r.total)}`,
  ].filter(Boolean).join('\n');

  return (
    <div style={{ minHeight: '100vh' }}>
      <header className="header">
        <div className="wrap header-in" style={{ flexWrap: 'nowrap' }}>
          <Logo />
          <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--muted)' }}>
            <T ru="Конструктор тоя" kk="Той конструкторы" /> · <T ru="шаг" kk="қадам" /> {step} / 5
          </span>
        </div>
        <div className="progress"><div style={{ width: `${step * 20}%` }} /></div>
      </header>

      <main className="wrap k-main">
        <div className="k-left">
          <div className="tabs" role="list">
            {STEPS.map(([ru, kk], i) => (
              <button key={ru} className="tab" aria-current={step === i + 1 ? 'step' : undefined} onClick={() => go(i + 1)}>
                {i + 1}. {lang === 'kk' ? kk : ru}
              </button>
            ))}
          </div>

          {step === 1 && (
            <section className="panel">
              <h1><T ru="Какой у вас той?" kk="Сізде қандай той?" /></h1>
              <div className="opt-grid">
                {cat.events.map((e) => (
                  <button key={e.id} className="opt" aria-pressed={sel.ev === e.id} onClick={() => { update({ ev: e.id }); go(2); }}>
                    {lang === 'kk' ? e.nameKk : e.name}
                  </button>
                ))}
              </div>
            </section>
          )}

          {step === 2 && (
            <section className="panel">
              <h1><T ru="Гости и дата" kk="Қонақтар мен күн" /></h1>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'flex-end' }}>
                <div style={{ flex: '1 1 260px' }}>
                  <div className="field-label" style={{ marginBottom: 8 }}><T ru="Гостей" kk="Қонақ" /> · {r.tables} <T ru="столов" kk="үстел" /></div>
                  <div className="stepper">
                    <button aria-label="Меньше гостей" onClick={() => update({ guests: clampGuests(sel.guests - 10) })}>−</button>
                    <span aria-live="polite">{sel.guests}</span>
                    <button aria-label="Больше гостей" onClick={() => update({ guests: clampGuests(sel.guests + 10) })}>+</button>
                  </div>
                  <div className="muted" style={{ fontSize: 13, marginTop: 8 }}>За одним столом — {TABLE_SIZE} гостей</div>
                  <input
                    type="range" min={MIN_GUESTS} max={MAX_GUESTS} step={10} value={sel.guests}
                    aria-label="Количество гостей" style={{ width: '100%', marginTop: 12, accentColor: '#161616' }}
                    onChange={(e) => update({ guests: clampGuests(Number(e.target.value)) })}
                  />
                </div>
                <label className="field-label" style={{ flex: '1 1 220px' }}>
                  <T ru="Желаемая дата" kk="Қалаған күн" />
                  <input type="date" className="input" value={sel.date} min={new Date().toISOString().slice(0, 10)} onChange={(e) => update({ date: e.target.value })} />
                </label>
              </div>
              <div className="hall-box">
                <div>
                  <small>ПОДХОДИТ ДЛЯ {sel.guests} ГОСТЕЙ</small>
                  <b>{r.hall === 'big' ? `${hall?.name} · до ${hall?.capacity}` : hall?.name}</b>
                  <em>{r.hall === 'big' ? 'В Малом зале столько гостей не поместятся' : 'Уютнее для камерного торжества'}</em>
                </div>
                <span className="tag-dark">подобрано</span>
              </div>
            </section>
          )}

          {step === 3 && (
            <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <h1 style={{ fontSize: 30, fontWeight: 800 }}><T ru="Выберите сет" kk="Сетті таңдаңыз" /></h1>
              <div className="grid g-sets">
                {cat.sets.map((s) => (
                  <button key={s.id} className="set-pick" aria-pressed={sel.set === s.id} onClick={() => update({ set: s.id })}>
                    <span className="ph ar-169" style={{ display: 'flex' }}>ФОТО СТОЛА</span>
                    <span className="set-body">
                      <span className="set-top"><b style={{ fontSize: 20 }}>{s.name}</b><span className="price" style={{ fontSize: 20 }}>{fmt(s.pricePerGuest)} / гость</span></span>
                      <span className="muted small">{s.description}</span>
                      <b style={{ fontSize: 14 }}>{sel.set === s.id ? '✓ Выбран' : 'Выбрать'}</b>
                    </span>
                  </button>
                ))}
              </div>
              {upsellSet && sel.set !== upsellSet.id && (
                <div className="upsell">
                  <span><b>{upsellSet.name}</b> дороже на {fmt(upsellSet.pricePerGuest - (r.set?.pricePerGuest ?? 0))} на гостя — +{fmt((upsellSet.pricePerGuest - (r.set?.pricePerGuest ?? 0)) * sel.guests)} на весь той. {upsellSet.description}</span>
                  <button className="btn btn-sm" onClick={() => update({ set: upsellSet.id })}>Выбрать {upsellSet.name}</button>
                </div>
              )}
            </section>
          )}

          {step === 4 && (
            <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <h1 style={{ fontSize: 30, fontWeight: 800 }}><T ru="Блюда и допы" kk="Тағамдар мен қосымшалар" /></h1>
              {recs.length > 0 && (
                <div className="rec-box">
                  <b>На {evName.toLowerCase()} обычно добавляют</b>
                  <div className="btn-row" style={{ gap: 8 }}>
                    {recs.map((x) => (
                      <button key={x.type + x.id} className="rec-btn" onClick={() => addRec(x)}>+ {x.label} · {fmt(x.price)}</button>
                    ))}
                  </div>
                </div>
              )}
              <div className="list-card">
                <div className="cap">Оформление и программа</div>
                {cat.addons.map((a) => (
                  <button key={a.id} className="toggle" aria-pressed={sel.addons.includes(a.id)} onClick={() => toggleAddon(a.id)}>
                    <b style={{ fontWeight: 600 }}>{sel.addons.includes(a.id) ? '✓' : '+'} {a.name}</b><span>{fmt(a.price)}</span>
                  </button>
                ))}
              </div>
              <div className="list-card">
                <div className="cap"><span>Блюда на стол · цена за стол</span><Link href="/menu" style={{ fontWeight: 700 }}>Всё меню →</Link></div>
                {cat.dishes.filter((d) => FEATURED_DISHES.includes(d.id)).map((d) =>
                  included.has(d.id) ? (
                    <div key={d.id} className="toggle included"><b style={{ fontWeight: 600 }}>✓ {d.name}</b><span>в сете</span></div>
                  ) : (
                    <button key={d.id} className="toggle" aria-pressed={sel.dishes.includes(d.id)} onClick={() => toggleDish(d.id)}>
                      <b style={{ fontWeight: 600 }}>{sel.dishes.includes(d.id) ? '✓' : '+'} {d.name}</b><span>{fmt(d.pricePerTable)} / стол</span>
                    </button>
                  ),
                )}
              </div>
            </section>
          )}

          {step === 5 && <FinalStep recs={recs} onAdd={addRec} />}

          <div className="nav-row">
            <button className="btn btn-white" onClick={() => go(step - 1)} disabled={step === 1} style={step === 1 ? { visibility: 'hidden' } : undefined}>← Назад</button>
            {step < 5 && <button className="btn" onClick={() => go(step + 1)}>Далее →</button>}
          </div>
        </div>

        <aside className="k-aside" aria-label="Ваш той">
          <div className="k" style={{ fontSize: 13, fontWeight: 600 }}>ВАШ ТОЙ</div>
          <div className="row"><span className="k">Мероприятие</span><b>{evName}</b></div>
          <div className="row"><span className="k">Гости</span><b>{sel.guests} · {r.tables} столов</b></div>
          {sel.date && <div className="row"><span className="k">Дата</span><b>{sel.date.split('-').reverse().join('.')}</b></div>}
          <div className="row"><span className="k">Зал</span><b>{r.hall === 'big' ? 'Большой' : 'Малый'}</b></div>
          <div className="row"><span className="k">Сет</span><b>{r.set?.name} · {fmt(r.base)}</b></div>
          <div className="row"><span className="k">Добавлено</span><b>{r.lines.length ? r.lines.map((l) => l.label).join(', ') : '—'}</b></div>
          <div className="total"><span style={{ fontWeight: 600 }}>Итого</span><b>{fmt(r.total)}</b></div>
          <div className="note">Ориентировочно. Цены допов и блюд — демо.</div>
          <a className="btn btn-white" href={waLink(`Здравствуйте! Хочу узнать про дату.\n\n${summary}`)} target="_blank" rel="noopener">
            <WaIcon size={20} color="#161616" /> Спросить про дату
          </a>
        </aside>
      </main>
    </div>
  );
}

function FinalStep({ recs, onAdd }: { recs: Recommendation[]; onAdd: (x: Recommendation) => void }) {
  const { sel, shareUrl } = useCalc();
  {
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [done, setDone] = useState<{ waUrl: string } | null>(null);
    const [copied, setCopied] = useState(false);
    const top = recs.find((x) => x.type === 'addon') ?? recs[0];

    async function submit(e: React.FormEvent) {
      e.preventDefault();
      setBusy(true); setError('');
      try {
        const res = await fetch('/api/leads', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, phone, selection: sel, source: 'constructor' }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? 'Ошибка');
        setDone(data);
        window.open(data.waUrl, '_blank', 'noopener');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Не удалось отправить. Попробуйте ещё раз.');
      } finally { setBusy(false); }
    }

    async function copy() {
      try { await navigator.clipboard.writeText(shareUrl()); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch {}
    }

    return (
      <section className="panel">
        <h1>Ваш расчёт готов</h1>
        <p className="muted" style={{ lineHeight: 1.6 }}>Сохраните его — пришлём расчёт в WhatsApp и подскажем свободные даты.</p>
        {top && (
          <div className="ok-box">
            <span><b>{top.label}</b> — часто добавляют · {fmt(top.price)}</span>
            <button className="btn btn-sm" onClick={() => onAdd(top)}>Добавить</button>
          </div>
        )}
        {done ? (
          <div className="ok-box" role="status" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
            <b>Заявка принята ✓</b>
            <span className="muted">Менеджер свяжется с вами. Если WhatsApp не открылся — нажмите кнопку.</span>
            <a className="btn" href={done.waUrl} target="_blank" rel="noopener">Открыть WhatsApp</a>
          </div>
        ) : (
          <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
              <label className="field-label">Имя<input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Как к вам обращаться" required autoComplete="name" /></label>
              <label className="field-label">WhatsApp<input className="input" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+7 7__ ___ __ __" required autoComplete="tel" /></label>
            </div>
            {error && <div className="err" role="alert">{error}</div>}
            <button className="btn" disabled={busy}>{busy ? 'Отправляем…' : 'Получить расчёт в WhatsApp'}</button>
          </form>
        )}
        <button className="btn btn-chip" onClick={copy}>{copied ? 'Ссылка скопирована ✓' : 'Скопировать ссылку на этот расчёт'}</button>

        <div style={{ borderTop: '1px solid var(--line)', paddingTop: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <b>Предоплата онлайн</b>
          <span className="muted small">Закрепите дату оплатой картой или через Kaspi — скоро. Пока менеджер пришлёт реквизиты в WhatsApp. [Условия предоплаты]</span>
          <PaymentMethods label={false} />
          <button className="btn" disabled style={{ opacity: 0.45 }}>Оплатить предоплату (скоро)</button>
        </div>
      </section>
    );
  }
}
