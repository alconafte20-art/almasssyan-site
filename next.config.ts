import type { NextConfig } from 'next';

/**
 * Две сборки:
 *  • обычная (npm run build) — полноценный сайт на Node.js: форма заявок → Битрикс24, оптимизация фото;
 *  • статическая для GitHub Pages (npm run build:pages) — временная витрина без сервера:
 *    форма открывает WhatsApp с готовым текстом заявки, фото отдаются как есть.
 */
const isPages = process.env.DEPLOY_TARGET === 'pages';
const basePath = isPages ? (process.env.PAGES_BASE_PATH ?? '').replace(/\/$/, '') : '';

const serverConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    formats: ['image/avif', 'image/webp'],
    qualities: [60, 75, 85],
    // исходники из Telegram — 800 px по длинной стороне, крупнее отдавать нечего
    deviceSizes: [420, 640, 828, 1080, 1280, 1600],
    imageSizes: [96, 160, 256, 384],
    minimumCacheTTL: 2678400,
  },
  poweredByHeader: false,
};

const pagesConfig: NextConfig = {
  // Cache Components и Partial Prefetching со статическим экспортом пока не поддерживаются (docs: static-exports)
  output: 'export',
  basePath,
  trailingSlash: true,
  images: {
    loader: 'custom',
    loaderFile: './src/lib/static-image-loader.ts',
    qualities: [60, 75, 85],
    deviceSizes: [420, 640, 828, 1080, 1280, 1600],
    imageSizes: [96, 160, 256, 384],
  },
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
    NEXT_PUBLIC_STATIC_EXPORT: '1',
  },
};

export default isPages ? pagesConfig : serverConfig;
