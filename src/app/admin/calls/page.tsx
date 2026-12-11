import type { Metadata } from 'next';
import Link from 'next/link';
import { Logo } from '@/components/Chrome';
import { AdminLogin, LogoutButton } from '@/components/admin/AdminBits';
import { CallButtons } from '@/components/admin/CallButtons';
import { db } from '@/server/db';
import { adminConfigured, isAdmin } from '@/server/admin';
import { CALL_SLOTS, currentSlot, dayKey, minutesNow } from '@/lib/callslots';
import { fmt } from '@/lib/pricing';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Звонки — Royal Rose', robots: { index: false, follow: false } };

type L = { id: string; name: string; phone: string; guests: number; total: number; callSlot: number | null; callDay: string | null; callResult: string | null; event: { name: string } };

function Row({ l }: { l: L }) {
  return (
    <li className="call-row">
      <div>
        <b>{l.name}</b> · <a href={`tel:${l.phone}`}>{l.phone}</a>
        <div className="muted small">{l.event.name}, {l.guests} гостей, ≈ {fmt(l.total)} · <Link href={`/admin/leads/${l.id}`}>карточка</Link></div>
      </div>
      <CallButtons id={l.id} result={l.callResult} />
    </li>
  );
}

export default async function CallsPage() {
  let body: React.ReactNode;
  if (!adminConfigured()) body = <section className="panel"><h1>Админка не настроена</h1></section>;
  else if (!(await isAdmin())) body = <AdminLogin />;
  else {
    const today = dayKey('today');
    const nowMin = minutesNow();
    const cur = currentSlot(nowMin);
    const leads = (await db.lead.findMany({
      where: { callDay: { not: null }, OR: [{ callDay: { gte: today } }, { callResult: 'missed' }] },
      orderBy: [{ callDay: 'asc' }, { callSlot: 'asc' }, { createdAt: 'asc' }],
      select: { id: true, name: true, phone: true, guests: true, total: true, callSlot: true, callDay: true, callResult: true, event: { select: { name: true } } },
      take: 300,
    })) as L[];
    const missed = leads.filter((l) => l.callResult === 'missed' && (l.callDay! < today || (l.callDay === today && l.callSlot! < (cur ?? 4))));
    const missedIds = new Set(missed.map((l) => l.id));
    const days = [...new Set(leads.filter((l) => l.callDay! >= today).map((l) => l.callDay!))];
    body = (
      <>
        <div className="row-between" style={{ alignItems: 'center' }}>
          <h1 className="h2" style={{ fontSize: 30 }}>Звонки</h1>
          <div className="btn-row" style={{ gap: 8 }}><LogoutButton /></div>
        </div>
        <div className="chips">
          <Link className="chip" href="/admin">Заявки</Link>
          <Link className="chip" href="/admin/inbox">Входящие</Link>
          <Link className="chip" aria-pressed href="/admin/calls">Звонки</Link>
          <Link className="chip" href="/admin/catalog">Каталог</Link>
          <Link className="chip" href="/admin/contracts">Договоры</Link>
          <Link className="chip" href="/admin/site">Сайт</Link>
          <Link className="chip" href="/admin/log">Журнал</Link>
        </div>
        <p className="muted small">Клиенты сами выбирают окно звонка в заявке. Окна: {CALL_SLOTS.map((s) => `${s.from}–${s.to}`).join(', ')}. Время Шымкента.</p>
        {missed.length > 0 && (
          <section className="panel">
            <h2 className="h3" style={{ marginTop: 0 }}>Недозвоны ({missed.length})</h2>
            <ul className="call-list">{missed.map((l) => <Row key={l.id} l={l} />)}</ul>
          </section>
        )}
        {days.length === 0 && missed.length === 0 && <p className="muted">Заявок с выбранным временем звонка пока нет.</p>}
        {days.map((d) => (
          <section key={d} className="panel">
            <h2 className="h3" style={{ marginTop: 0 }}>{d === today ? 'Сегодня' : d === dayKey('tomorrow') ? 'Завтра' : d} <span className="muted small">{d}</span></h2>
            {CALL_SLOTS.map((s) => {
              const rows = leads.filter((l) => l.callDay === d && l.callSlot === s.id && !missedIds.has(l.id));
              if (!rows.length) return null;
              const now = d === today && cur === s.id;
              return (
                <div key={s.id} style={{ marginTop: 10 }}>
                  <div className="call-slot">{now && <i className="call-now">сейчас</i>} {s.from}–{s.to} · {s.label} <span className="muted small">({rows.length})</span></div>
                  <ul className="call-list">{rows.map((l) => <Row key={l.id} l={l} />)}</ul>
                </div>
              );
            })}
          </section>
        ))}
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
