'use client';

import { useCart } from './store';
import { CartPanel } from './CartPanel';
import { fmtShort } from '@/lib/pricing';
import { useLang, useTr } from '@/components/ctx';

/**
 * Две колонки: слева контент страницы, справа липкая панель «Ваш банкет» (≥1024px).
 * Сворачивание: панель уезжает вправо (transform), левая колонка плавно занимает место
 * (transition на grid-template-columns). Число колонок во внутренних сетках не меняется (см. .fixed-grid).
 */
export function Shell({ children }: { children: React.ReactNode }) {
  const { panelOpen } = useCart();
  const tr = useTr();
  return (
    <>
      <div className={`shell ${panelOpen ? 'is-open' : 'is-closed'}`}>
        <div className="shell-main">{children}</div>
        <aside className="shell-side" aria-label={tr('Ваш банкет')} inert={!panelOpen}>
          <CartPanel variant="side" />
        </aside>
      </div>
      <PanelPill />
    </>
  );
}

/** Пилюля у правого края, когда панель свёрнута: «Ваш банкет · ≈ 9,4 млн ›». */
function PanelPill() {
  const { panelOpen, openPanel, result } = useCart();
  const { lang } = useLang();
  const tr = useTr();
  if (panelOpen) return null;
  return (
    <button className="pill-side" onClick={openPanel} aria-label={tr('Открыть панель «Ваш банкет»')}>
      {tr('Ваш банкет · ≈ {sum} ›', { sum: fmtShort(result.total, lang) })}
    </button>
  );
}
