import type { MetadataRoute } from 'next';
import { site } from '@/content/site';
import { cars } from '@/lib/cars';

// Дата последнего изменения каталога — дата самого свежего объявления (без new Date(), чтобы страница оставалась статичной)
const lastCatalog = cars.reduce((max, c) => (c.postedAt && c.postedAt > max ? c.postedAt : max), '2026-01-01T00:00:00Z');

export default function sitemap(): MetadataRoute.Sitemap {
  const base = site.url.replace(/\/$/, '');
  return [
    { url: `${base}/`, lastModified: lastCatalog, changeFrequency: 'weekly', priority: 1 },
    { url: `${base}/catalog`, lastModified: lastCatalog, changeFrequency: 'daily', priority: 0.9 },
    { url: `${base}/buy`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${base}/contacts`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${base}/privacy`, changeFrequency: 'yearly', priority: 0.2 },
    ...cars.map((c) => ({
      url: `${base}/catalog/${c.slug}`,
      lastModified: c.postedAt ?? undefined,
      changeFrequency: 'weekly' as const,
      priority: 0.6,
    })),
  ];
}
