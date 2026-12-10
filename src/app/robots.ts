import type { MetadataRoute } from 'next';

// Служебные адреса (менеджер, одноразовые ссылки, API) не индексируются
export default function robots(): MetadataRoute.Robots {
  const base = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '');
  return { rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/s/', '/v/', '/api/', '/calc'] }, ...(base ? { sitemap: `${base}/sitemap.xml` } : {}) };
}
