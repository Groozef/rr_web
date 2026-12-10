import { db } from '@/server/db';

export const dynamic = 'force-dynamic';

// Отдаёт фото и логотип, загруженные в админке. Id меняется при каждой замене файла, поэтому кэш вечный.
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!/^[A-Za-z0-9_-]{10,40}$/.test(id)) return new Response('Not found', { status: 404 });
  const img = await db.siteImage.findUnique({ where: { id } }).catch(() => null);
  if (!img) return new Response('Not found', { status: 404 });
  return new Response(new Uint8Array(img.data), {
    headers: {
      'Content-Type': img.mime,
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
    },
  });
}
