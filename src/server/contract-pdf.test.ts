import { describe, expect, it } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import { renderContractPdf, wrap } from './contract-pdf';

// 1x1 PNG
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const long = Array.from({ length: 120 }, () => 'Қазақша мәтін және русский текст: Заказчик обязуется оплатить услуги.').join(' ');

describe('PDF договора', () => {
  it('собирается с кириллицей, казахскими буквами и подписью, несколько страниц', async () => {
    const bytes = await renderContractPdf({
      status: 'signed', templateVersion: 'v1', contentHash: 'a'.repeat(64), signedAt: new Date('2027-06-01T10:00:00Z'), signerName: 'Ахметова Динара Ғалымқызы', signerIp: '1.2.3.4', signature: PNG,
      body: [{ h: '1. Предмет договора', p: [long, long, 'Өңдеу ұңғы һәм і.'] }, { h: '2. Оплата', p: ['Сумма 4 500 000 ₸'] }],
    });
    expect(Buffer.from(bytes.slice(0, 4)).toString()).toBe('%PDF');
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBeGreaterThan(1);
  }, 30_000); // рендер с встроенным шрифтом занимает 4–8 секунд, особенно под нагрузкой
  it('неподписанный договор без блока подписи не падает', async () => {
    const bytes = await renderContractPdf({ status: 'sent', templateVersion: 'v1', contentHash: 'b', signedAt: null, signerName: null, signerIp: null, signature: null, body: [{ h: 'Заголовок', p: ['Текст'] }] });
    expect(bytes.length).toBeGreaterThan(1000);
  });
  it('wrap режет слишком длинные слова', async () => {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont((await import('pdf-lib')).StandardFonts.Helvetica);
    const lines = wrap('x'.repeat(500), font, 10, 100);
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.every((l) => font.widthOfTextAtSize(l, 10) <= 100)).toBe(true);
  });
});
