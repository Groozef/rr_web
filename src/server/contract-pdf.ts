// PDF договора: полный текст, условия, подпись, время, IP и контрольная сумма. Шрифт Noto Sans (OFL) лежит в репозитории: кириллица и казахские буквы.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { PDFDocument, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import type { ContractSection } from '@/lib/contract';

export type PdfContract = {
  status: string; body: ContractSection[]; contentHash: string; templateVersion: string;
  signedAt: Date | null; signerName: string | null; signature: string | null; signerIp: string | null;
};

const A4 = { w: 595.28, h: 841.89 };
const M = { x: 56, top: 60, bottom: 60 };
const INK = rgb(0.086, 0.086, 0.086);
const MUTED = rgb(0.36, 0.34, 0.32);

/** Разбивает текст на строки по ширине, длинные слова режет. */
export function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const lines: string[] = [];
  for (const para of text.split('\n')) {
    let cur = '';
    for (const word of para.split(/\s+/).filter(Boolean)) {
      let w = word;
      while (font.widthOfTextAtSize(w, size) > width) { // слово длиннее строки
        let n = w.length;
        while (n > 1 && font.widthOfTextAtSize(w.slice(0, n), size) > width) n--;
        if (cur) { lines.push(cur); cur = ''; }
        lines.push(w.slice(0, n)); w = w.slice(n);
      }
      const next = cur ? `${cur} ${w}` : w;
      if (font.widthOfTextAtSize(next, size) <= width) cur = next;
      else { lines.push(cur); cur = w; }
    }
    lines.push(cur);
  }
  return lines;
}

const fontPath = (f: string) => path.join(process.cwd(), 'src', 'assets', 'fonts', f);

export async function renderContractPdf(c: PdfContract): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const [reg, bold] = await Promise.all([readFile(fontPath('NotoSans-Regular.ttf')), readFile(fontPath('NotoSans-Bold.ttf'))]);
  const font = await doc.embedFont(reg, { subset: true });
  const fontB = await doc.embedFont(bold, { subset: true });
  doc.setTitle('Договор — Royal Rose');
  doc.setProducer('Royal Rose');

  let page: PDFPage = doc.addPage([A4.w, A4.h]);
  let y = A4.h - M.top;
  const width = A4.w - M.x * 2;
  const ensure = (need: number) => { if (y - need < M.bottom) { page = doc.addPage([A4.w, A4.h]); y = A4.h - M.top; } };
  const write = (text: string, opt: { size?: number; bold?: boolean; color?: ReturnType<typeof rgb>; gap?: number } = {}) => {
    const size = opt.size ?? 10.5, f = opt.bold ? fontB : font, lh = size * 1.45;
    for (const line of wrap(text, f, size, width)) {
      ensure(lh);
      y -= lh;
      if (line) page.drawText(line, { x: M.x, y, size, font: f, color: opt.color ?? INK });
    }
    y -= opt.gap ?? 4;
  };

  write('Договор на организацию банкета', { size: 18, bold: true, gap: 10 });
  for (const s of c.body) {
    ensure(40);
    write(s.h, { size: 12, bold: true, gap: 2 });
    for (const p of s.p) write(p, { gap: 5 });
    y -= 4;
  }

  if (c.status === 'signed') {
    ensure(150);
    y -= 8;
    page.drawLine({ start: { x: M.x, y }, end: { x: A4.w - M.x, y }, thickness: 0.6, color: MUTED });
    y -= 6;
    write('Подписано заказчиком', { size: 12, bold: true });
    write(`${c.signerName ?? ''}${c.signedAt ? `, ${c.signedAt.toLocaleString('ru-RU', { timeZone: 'Asia/Almaty', dateStyle: 'long', timeStyle: 'short' })}` : ''}`);
    if (c.signature?.startsWith('data:image/png;base64,')) {
      try {
        const img = await doc.embedPng(Buffer.from(c.signature.split(',')[1], 'base64'));
        const scale = Math.min(220 / img.width, 90 / img.height, 1);
        ensure(img.height * scale + 8);
        y -= img.height * scale + 4;
        page.drawImage(img, { x: M.x, y, width: img.width * scale, height: img.height * scale });
        y -= 6;
      } catch { /* подпись не читается как PNG: показываем остальное */ }
    }
    write(`IP: ${c.signerIp ?? '—'}   Версия шаблона: ${c.templateVersion}`, { size: 8.5, color: MUTED, gap: 1 });
    write(`SHA-256 текста: ${c.contentHash}`, { size: 8.5, color: MUTED });
  }

  const pages = doc.getPages();
  pages.forEach((p, i) => p.drawText(`Royal Rose · ${i + 1} / ${pages.length}`, { x: M.x, y: 28, size: 8, font, color: MUTED }));
  return doc.save();
}
