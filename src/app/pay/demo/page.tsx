'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Logo } from '@/components/Chrome';

// Страница «банка» для демо-провайдера. Деньги не списываются. С боевым эквайрингом пользователь попадает на страницу банка.
function DemoPay() {
  const router = useRouter();
  const id = useSearchParams().get('payment') ?? '';
  const [busy, setBusy] = useState(false);

  async function finish(ok: boolean) {
    setBusy(true);
    await fetch('/api/payments/demo-complete', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ paymentId: id, ok }) }).catch(() => {});
    router.push(`/pay/result?payment=${encodeURIComponent(id)}`);
  }

  return (
    <main className="wrap" style={{ maxWidth: 520, padding: '48px 20px' }}>
      <Logo />
      <section className="panel" style={{ marginTop: 24 }}>
        <span className="badge" style={{ alignSelf: 'flex-start' }}>ДЕМО</span>
        <h1>Оплата предоплаты</h1>
        <p className="muted small">Это тестовая страница оплаты: деньги не списываются. В боевой версии здесь будет страница банка (карта, Kaspi и т. д.).</p>
        <button className="btn" disabled={busy || !id} onClick={() => finish(true)}>Оплатить (демо)</button>
        <button className="btn btn-chip" disabled={busy || !id} onClick={() => finish(false)}>Отменить</button>
      </section>
    </main>
  );
}

export default function Page() {
  return <Suspense><DemoPay /></Suspense>;
}
