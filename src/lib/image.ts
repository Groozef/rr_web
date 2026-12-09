// Загрузка фото из админки: тип определяем по первым байтам, а не по имени или заголовку файла.
export const MAX_IMAGE_BYTES = 1_500_000; // фото сжимается в браузере до загрузки; это потолок для сервера

export type ImageMime = 'image/jpeg' | 'image/png' | 'image/webp';

/** Возвращает тип изображения по сигнатуре или null. SVG и всё остальное не принимаем (в SVG бывает скрипт). */
export function sniffImage(b: Uint8Array): ImageMime | null {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) return 'image/png';
  if (b.length >= 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return 'image/webp';
  return null;
}

export const IMG_URL = /^\/api\/img\/[A-Za-z0-9_-]{10,40}$/;
export const imgUrl = (id: string) => `/api/img/${id}`;
export const imgId = (url: string | null | undefined) => (url && IMG_URL.test(url) ? url.slice('/api/img/'.length) : null);
