import type { MetadataRoute } from 'next';

const BASE = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000');

export default function sitemap(): MetadataRoute.Sitemap {
  const pages: [string, number][] = [['/', 1], ['/about', 0.9], ['/menu', 0.8], ['/kyz-uzatu', 0.8], ['/resto', 0.7], ['/rules', 0.3]];
  return pages.map(([p, priority]) => ({ url: BASE + p, changeFrequency: 'weekly', priority }));
}
