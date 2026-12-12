import type { Metadata } from 'next';
import Link from 'next/link';
import { Logo } from '@/components/Chrome';
import { AdminLogin, LogoutButton } from '@/components/admin/AdminBits';
import { db } from '@/server/db';
import { adminConfigured, isAdmin } from '@/server/admin';
import { buildAnalytics } from '@/lib/analytics';
import { CALL_SLOTS } from '@/lib/callslots';
import { fmt } from '@/lib/pricing';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Аналитика — Royal Rose', robots: { index: false, follow: false } };

const DAYS = 90;
const bar = (w: number, color = 'var(--ink)') => <div style={{ background: 'var(--bg)', borderRadius: 8, height: 10, overflow: 'hidden' }}><div style={{ width: `${Math.max(2, Math.min(100, w))}%`, height: '100%', background: color }} /></div>;

export default async function AnalyticsPage() {
  let body: React.ReactNode;
  if (!adminConfigured()) body = <section className="panel"><h1>Админка не настроена</h1></section>;
  else if (!(await isAdmin())) body = <AdminLogin />;
  else {
    const since = new Date(Date.now() - DAYS * 86_400_000);
    const [leads, contracts, payments, logs, events] = await Promise.all([
      db.lead.findMany({ where: { createdAt: { gte: since } }, select: { id: true, createdAt: true, status: true, total: true, guests: true, eventId: true, callSlot: true, callResult: true, source: true }, take: 5000 }),
      db.contract.findMany({ where: { createdAt: { gte: since } }, select: { id: true, leadId: true, status: true, terms: true, signedAt: true }, take: 3000 }),
      db.payment.findMany({ where: { createdAt: { gte: since } }, select: { contractId: true, amount: true, createdAt: true }, take: 5000 }),
      db.eventLog.findMany({ where: { createdAt: { gte: since }, type: { in: ['rec_shown', 'rec_click'] } }, select: { type: true, payload: true }, take: 50000 }),
      db.eventType.findMany({ select: { id: true, name: true } }),
    ]);
    const evName = new Map(events.map((e) => [e.id, e.name]));
    const a = buildAnalytics({ leads, contracts, payments, logs, days: DAYS, contractIdToLead: Object.fromEntries(contracts.map((c) => [c.id, c.leadId])) });
    const maxWeek = Math.max(1, ...a.weekly.map((w) => w.leads));
    const maxEv = Math.max(1, ...a.byEvent.map((e) => e.n));
    body = (
      <>
        <div className="row-between" style={{ alignItems: 'center' }}>
          <h1 className="h2" style={{ fontSize: 30 }}>Аналитика</h1>
          <div className="btn-row" style={{ gap: 8 }}><LogoutButton /></div>
        </div>
        <div className="chips">
          <Link className="chip" href="/admin">Заявки</Link>
          <Link className="chip" href="/admin/inbox">Входящие</Link>
          <Link className="chip" href="/admin/calls">Звонки</Link>
          <Link className="chip" aria-pressed href="/admin/analytics">Аналитика</Link>
          <Link className="chip" href="/admin/catalog">Каталог</Link>
          <Link className="chip" href="/admin/contracts">Договоры</Link>
          <Link className="chip" href="/admin/site">Сайт</Link>
          <Link className="chip" href="/admin/log">Журнал</Link>
        </div>
        <p className="muted small">За последние {DAYS} дней. Данные из сайта: заявки, договоры, предоплаты и показы рекомендаций.</p>

        <section className="panel">
          <h2 className="h3" style={{ marginTop: 0 }}>Деньги</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12 }}>
            <div><div className="muted small">Подписано договоров на</div><b style={{ fontSize: 22 }}>{fmt(a.money.signedTotal)}</b></div>
            <div><div className="muted small">Предоплат получено</div><b style={{ fontSize: 22 }}>{fmt(a.money.prepaid)}</b></div>
            <div><div className="muted small">Ещё ждём по договорам</div><b style={{ fontSize: 22 }}>{fmt(a.money.pending)}</b></div>
            <div><div className="muted small">Средний расчёт заявки</div><b style={{ fontSize: 22 }}>{fmt(a.money.avgCheck)}</b><div className="muted small">≈ {a.money.avgGuests} гостей</div></div>
          </div>
        </section>

        <section className="panel">
          <h2 className="h3" style={{ marginTop: 0 }}>Воронка</h2>
          <div style={{ display: 'grid', gap: 10 }}>
            {a.funnel.map((f) => (
              <div key={f.label}>
                <div className="row-between"><span>{f.label}</span><b>{f.n} <span className="muted small">· {f.pct}%</span></b></div>
                {bar(f.pct)}
              </div>
            ))}
          </div>
        </section>

        <section className="panel">
          <h2 className="h3" style={{ marginTop: 0 }}>Какие банкеты заказывают</h2>
          <div style={{ display: 'grid', gap: 10 }}>
            {a.byEvent.map((e) => (
              <div key={e.id}>
                <div className="row-between"><span>{evName.get(e.id) ?? e.id}</span><span><b>{e.n}</b> <span className="muted small">· ≈ {e.avgGuests} гостей · {fmt(e.avgTotal)} · договоров {e.signed}</span></span></div>
                {bar((e.n / maxEv) * 100)}
              </div>
            ))}
            {!a.byEvent.length && <span className="muted">Заявок пока нет.</span>}
          </div>
        </section>

        <section className="panel">
          <h2 className="h3" style={{ marginTop: 0 }}>Окна звонка: когда клиенты дозваниваются</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12 }}>
            {a.calls.map((c) => (
              <div key={c.slot} className="call-row" style={{ display: 'block' }}>
                <b>{CALL_SLOTS[c.slot].from}–{CALL_SLOTS[c.slot].to}</b>
                <div className="muted small">{CALL_SLOTS[c.slot].label}</div>
                <div>Заявок: <b>{c.n}</b></div>
                <div className="muted small">дозвонились {c.reached}, недозвон {c.missed}{c.rate !== null ? ` · ${c.rate}%` : ''}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="panel">
          <h2 className="h3" style={{ marginTop: 0 }}>Рекомендации: что предлагаем и что берут</h2>
          {a.recs.length ? (
            <div style={{ display: 'grid', gap: 8 }}>
              {a.recs.map((r) => (
                <div key={r.key} className="row-between"><span>{r.key}</span><span><b>{r.ctr}%</b> <span className="muted small">· показано {r.shown}, выбрали {r.clicks}</span></span></div>
              ))}
            </div>
          ) : <span className="muted">Пока нет показов: статистика появится, когда клиенты начнут пользоваться калькулятором.</span>}
        </section>

        <section className="panel">
          <h2 className="h3" style={{ marginTop: 0 }}>Заявки по неделям</h2>
          <div style={{ display: 'grid', gap: 8 }}>
            {a.weekly.map((w) => (<div key={w.week}><div className="row-between"><span>с {w.week}</span><b>{w.leads}</b></div>{bar((w.leads / maxWeek) * 100)}</div>))}
            {!a.weekly.length && <span className="muted">Заявок пока нет.</span>}
          </div>
          {a.bySource.length > 0 && <p className="muted small" style={{ marginBottom: 0 }}>Источники: {a.bySource.map((s) => `${s.name} ${s.n}`).join(', ')}</p>}
        </section>
      </>
    );
  }
  return (
    <main className="wrap" style={{ paddingTop: 24, paddingBottom: 64, display: 'grid', gap: 14 }}>
      <Logo />
      {body}
    </main>
  );
}
