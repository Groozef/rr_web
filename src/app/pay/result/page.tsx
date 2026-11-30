import Link from 'next/link';
import { db } from '@/server/db';
import { Logo } from '@/components/Chrome';
import { fmt } from '@/lib/pricing';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Предоплата — Royal Rose' };

export default async function Result({ searchParams }: { searchParams: Promise<{ payment?: string }> }) {
  const { payment: id } = await searchParams;
  const p = id ? await db.payment.findUnique({ where: { id } }) : null;

  const view =
    !p ? { title: 'Платёж не найден', text: 'Проверьте ссылку или напишите нам в WhatsApp.' }
    : p.status === 'paid' ? { title: 'Предоплата получена ✓', text: `Сумма ${fmt(p.amount)}. Дата закреплена за вами, менеджер свяжется с вами для подтверждения деталей.` }
    : p.status === 'pending' ? { title: 'Ждём подтверждения оплаты', text: 'Банк ещё не подтвердил платёж. Обновите страницу через минуту. Если деньги списались, а статус не изменился, напишите нам.' }
    : { title: 'Оплата не прошла', text: 'Платёж отменён или отклонён. Вы можете попробовать ещё раз или оплатить другим способом, менеджер подскажет.' };

  return (
    <main className="wrap" style={{ maxWidth: 560, padding: '48px 20px' }}>
      <Logo />
      <section className="panel" style={{ marginTop: 24 }}>
        <h1>{view.title}</h1>
        <p className="muted" style={{ lineHeight: 1.6 }}>{view.text}</p>
        <Link href="/" className="btn">На главную</Link>
      </section>
    </main>
  );
}
