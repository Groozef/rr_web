'use client';

import { useEffect, useRef, useState } from 'react';

/** Поле для подписи: рисуется пальцем, мышью или стилусом. onChange отдаёт PNG (data URL) или null, если пусто. */
export function SignaturePad({ onChange }: { onChange: (dataUrl: string | null) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const points = useRef(0);
  const [empty, setEmpty] = useState(true);

  useEffect(() => {
    const c = ref.current!;
    const ratio = window.devicePixelRatio || 1;
    c.width = c.clientWidth * ratio;
    c.height = c.clientHeight * ratio;
    const ctx = c.getContext('2d')!;
    ctx.scale(ratio, ratio);
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#161616';
  }, []);

  const pos = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const down = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = true;
    const { x, y } = pos(e);
    const ctx = ref.current!.getContext('2d')!;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 0.1, y + 0.1);
    ctx.stroke();
  };
  const move = (e: React.PointerEvent) => {
    if (!drawing.current) return;
    const { x, y } = pos(e);
    const ctx = ref.current!.getContext('2d')!;
    ctx.lineTo(x, y);
    ctx.stroke();
    points.current += 1;
  };
  const up = () => {
    if (!drawing.current) return;
    drawing.current = false;
    if (points.current >= 15) { setEmpty(false); onChange(ref.current!.toDataURL('image/png')); }
  };
  const clear = () => {
    const c = ref.current!;
    c.getContext('2d')!.clearRect(0, 0, c.width, c.height);
    points.current = 0;
    setEmpty(true);
    onChange(null);
  };

  return (
    <div className="sig">
      <canvas ref={ref} className="sig-canvas" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} aria-label="Поле для подписи" />
      <div className="sig-foot">
        <span className="muted small">{empty ? 'Нарисуйте подпись в рамке' : 'Подпись готова'}</span>
        <button type="button" className="btn btn-chip btn-sm" onClick={clear}>Очистить</button>
      </div>
    </div>
  );
}
