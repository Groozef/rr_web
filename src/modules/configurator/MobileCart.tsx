'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useCart } from './store';
import { CartPanel } from './CartPanel';
import { useCatalog, useEventName, useLang, useSite, useTr } from '@/components/ctx';
import { fmtShort } from '@/lib/pricing';
import { waLink } from '@/lib/contact';
import { WaIcon } from '@/components/Chrome';

/** Нижняя плашка «Қыз ұзату · 350 гостей · ≈ 7,7 млн ›» и шторка с панелью (<1024px). */
export function MobileCart() {
  const site = useSite();
  const { sel, result, sheet, setSheet, present } = useCart();
  const cat = useCatalog();
  const { lang } = useLang();
  const tr = useTr();
  const evName = useEventName();
  const pathname = usePathname();
  const [drag, setDrag] = useState(0);
  const startY = useRef<number | null>(null);

  const ev = cat.events.find((e) => e.id === sel.ev);
  const title = ev ? evName(ev) : tr('Ваш банкет');

  useEffect(() => { setSheet(false); }, [pathname, setSheet]);
  useEffect(() => {
    document.body.style.overflow = sheet ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [sheet]);
  useEffect(() => {
    if (!sheet) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setSheet(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sheet, setSheet]);

  // на оформлении, в админке и на одноразовых ссылках плашка не нужна
  if (pathname === '/' || ['/calc', '/admin', '/s/', '/v/'].some((p) => pathname.startsWith(p))) return null;

  const onDown = (e: React.PointerEvent) => { startY.current = e.clientY; (e.target as HTMLElement).setPointerCapture(e.pointerId); };
  const onMove = (e: React.PointerEvent) => { if (startY.current !== null) setDrag(Math.max(0, e.clientY - startY.current)); };
  const onUp = () => { if (drag > 90) setSheet(false); setDrag(0); startY.current = null; };

  return (
    <>
      <div className="mcart-bar">
        <button className="mcart-main" onClick={() => setSheet(true)} aria-haspopup="dialog">
          <b>{title}</b> · {tr('{n} гостей', { n: sel.guests })} · ≈ {fmtShort(result.total, lang)} ›
        </button>
        {!present && (
          <a className="mcart-wa" href={site.wa()} target="_blank" rel="noopener" aria-label="WhatsApp"><WaIcon size={24} color="#161616" /></a>
        )}
      </div>

      {sheet && (
        <div className="sheet-wrap" role="dialog" aria-modal="true" aria-label={tr('Ваш банкет')}>
          <div className="sheet-back" onClick={() => setSheet(false)} />
          <div className="sheet" style={{ transform: `translateY(${drag}px)`, transition: drag ? 'none' : undefined }}>
            <div className="sheet-grab" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
              <span />
            </div>
            <div className="sheet-body"><CartPanel variant="sheet" /></div>
          </div>
        </div>
      )}
    </>
  );
}
