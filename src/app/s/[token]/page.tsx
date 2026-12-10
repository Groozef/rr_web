import type { Metadata } from 'next';
import { Logo } from '@/components/Chrome';
import { peekLinkInfo } from '@/server/links';
import { CONFIG } from '@/lib/config';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Персональная ссылка — Royal Rose', robots: { index: false, follow: false }, referrer: 'no-referrer' };

const MESSAGES = {
  used: ['Ссылка уже открыта', 'Эта ссылка одноразовая и уже была открыта на другом устройстве. Если это были не вы, сообщите менеджеру. Если вы, откройте её там же или попросите новую.'],
  expired: ['Срок ссылки истёк', 'Срок действия ссылки закончился. Попросите менеджера отправить новую.'],
  invalid: ['Ссылка недействительна', 'Проверьте, что скопировали её полностью, или попросите менеджера отправить новую.'],
} as const;

// Страница с кнопкой «Открыть»: ссылку «забирает» тот, кто нажал. Боты-предпросмотры мессенджеров кнопку не нажимают,
// поэтому ссылка не сгорает от превью в чате.
export default async function OneTimeLink({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const info = await peekLinkInfo(token);
  const kind = info.kind;
  const state = kind === 'admin' ? 'invalid' : info.state;
  const isForm = kind === 'form';
  return (
    <main className="wrap" style={{ maxWidth: 560, padding: '48px 20px' }}>
      <Logo />
      <section className="panel" style={{ marginTop: 24 }}>
        {state === 'ok' ? (
          <>
            <h1>{isForm ? 'Анкета банкета' : 'Персональная ссылка'}</h1>
            <p className="muted" style={{ lineHeight: 1.6 }}>
              {isForm
                ? `Ссылка личная и действует ${CONFIG.formLinkTtlHours / 24} суток. Откройте её на том устройстве, где будете заполнять анкету: после открытия другой человек по ней уже не попадёт, а вы сможете возвращаться к анкете.`
                : `Ссылка одноразовая и действует ${CONFIG.linkTtlMinutes} минут. Откройте её на том устройстве, где будете смотреть: после открытия другой человек по ней уже не попадёт.`}
            </p>
            <form method="POST" action="/api/link/open">
              <input type="hidden" name="token" value={token} />
              <button className="btn" type="submit">Открыть</button>
            </form>
          </>
        ) : (
          <>
            <h1>{MESSAGES[state][0]}</h1>
            <p className="muted" style={{ lineHeight: 1.6 }}>{MESSAGES[state][1]}</p>
          </>
        )}
      </section>
    </main>
  );
}
