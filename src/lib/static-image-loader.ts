/**
 * Загрузчик картинок для статической версии (GitHub Pages): сервера-оптимизатора нет,
 * поэтому отдаём исходный файл и только добавляем basePath (адрес репозитория).
 * Параметр w нужен Next.js для srcset; GitHub Pages его игнорирует.
 */
export default function staticImageLoader({ src, width }: { src: string; width: number; quality?: number }) {
  if (/^https?:\/\//.test(src)) return src;
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
  return `${base}${src}?w=${width}`;
}
