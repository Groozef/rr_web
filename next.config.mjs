/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Подробное меню убрано: «Меню и цены» с раскрывающимся составом стало единственным местом
  async redirects() {
    return [{ source: '/menu', destination: '/prices', permanent: true }];
  },
  // шрифты для PDF договора читаются с диска: без этого Vercel их не положит в функцию
  outputFileTracingIncludes: {
    '/api/internal/contract-pdf': ['./src/assets/fonts/**'],
    '/api/admin/contracts/[id]/pdf': ['./src/assets/fonts/**'],
  },
};

export default nextConfig;
