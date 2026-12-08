/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // шрифты для PDF договора читаются с диска: без этого Vercel их не положит в функцию
  outputFileTracingIncludes: {
    '/api/internal/contract-pdf': ['./src/assets/fonts/**'],
    '/api/admin/contracts/[id]/pdf': ['./src/assets/fonts/**'],
  },
};

export default nextConfig;
