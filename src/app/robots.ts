import type { MetadataRoute } from 'next';

// Служебные адреса (менеджер, одноразовые ссылки, API) не индексируются
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/s/', '/v/', '/api/'] } };
}
