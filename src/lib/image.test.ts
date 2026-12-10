import { describe, expect, it } from 'vitest';
import { imgId, sniffImage } from './image';

const bytes = (...n: number[]) => Uint8Array.from(n);

describe('загрузка изображений', () => {
  it('узнаёт JPEG, PNG и WebP по сигнатуре', () => {
    expect(sniffImage(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe('image/jpeg');
    expect(sniffImage(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0))).toBe('image/png');
    expect(sniffImage(bytes(0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50))).toBe('image/webp');
  });

  it('SVG, HTML и мусор отвергаются, даже если назвать файл .png', () => {
    expect(sniffImage(new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'))).toBeNull();
    expect(sniffImage(new TextEncoder().encode('<html>'))).toBeNull();
    expect(sniffImage(bytes())).toBeNull();
  });

  it('id берётся только из нашей ссылки', () => {
    expect(imgId('/api/img/cm1abcdefghijk123')).toBe('cm1abcdefghijk123');
    expect(imgId('https://evil.example/api/img/cm1abcdefghijk123')).toBeNull();
    expect(imgId('/api/img/../../etc/passwd')).toBeNull();
    expect(imgId(null)).toBeNull();
  });
});
