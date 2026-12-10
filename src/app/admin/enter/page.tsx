import type { Metadata } from 'next';
import { Logo } from '@/components/Chrome';
import { peekLinkInfo } from '@/server/links';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Вход — Royal Rose', robots: { index: false, follow: false }, referrer: 'no-referrer' };

const MESSAGES = {
  used: ['Ссылка уже использована', 'Эта ссылка одноразовая. Если входили не вы, сообщите руководителю. Новую ссылку можно получить у бота командой /admin.'],
  expired: ['Срок ссылки истёк', 'Ссылка действует 5 минут. Получите новую у бота командой /admin.'],
  invalid: ['Ссылка недействительна', 'Проверьте, что скопировали её полностью, или получите новую у бота командой /admin.'],
} as const;

// Страница с кнопкой «Войти»: ссылку «забирает» тот, кто нажал. Превью мессенджера кнопку не нажимает.
export default async function Enter({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const token = (await searchParams).t ?? '';
  const { state, kind } = await peekLinkInfo(token);
  const ok = state === 'ok' && kind === 'admin';
  const m = ok ? null : MESSAGES[state === 'ok' ? 'invalid' : state];
  return (
    <main className="wrap" style={{ maxWidth: 560, padding: '48px 20px' }}>
      <Logo />
      <section className="panel" style={{ marginTop: 24 }}>
        {ok ? (
          <>
            <h1>Вход в админку</h1>
            <p className="muted" style={{ lineHeight: 1.6 }}>Ссылка одноразовая и действует 5 минут. Нажмите кнопку на том устройстве, где будете работать.</p>
            <form method="POST" action="/api/admin/enter">
              <input type="hidden" name="token" value={token} />
              <button className="btn" type="submit">Войти</button>
            </form>
          </>
        ) : (
          <>
            <h1>{m![0]}</h1>
            <p className="muted" style={{ lineHeight: 1.6 }}>{m![1]}</p>
          </>
        )}
      </section>
    </main>
  );
}
