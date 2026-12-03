// Генерирует обложку для соцсетей (src/app/opengraph-image.jpg) из фото каталога.
// Запуск: node scripts/make-og.mjs [путь к фото]
import sharp from 'sharp';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const photo = process.argv[2] ?? path.join(ROOT, 'public/cars/21879/1.jpg');
const W = 1200, H = 630;

const base = await sharp(photo).resize(W, H, { fit: 'cover', position: 'centre' }).modulate({ brightness: 0.55, saturation: 0.75 }).toBuffer();
const overlay = Buffer.from(`
<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#0a0a0b" stop-opacity="0.95"/>
      <stop offset="0.55" stop-color="#0a0a0b" stop-opacity="0.55"/>
      <stop offset="1" stop-color="#0a0a0b" stop-opacity="0.1"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#g)"/>
  <text x="64" y="96" font-family="Arial Narrow, Arial, sans-serif" font-size="30" font-weight="700" letter-spacing="3" fill="#f4f2ed">ALMASSSYAN</text>
  <text x="64" y="138" font-family="Consolas, monospace" font-size="20" letter-spacing="3" fill="#8d8f95">ХОРГОС · КИТАЙ</text>
  <text x="60" y="400" font-family="Arial Narrow, Arial, sans-serif" font-size="132" font-weight="700" fill="#f4f2ed" letter-spacing="-2">АВТО</text>
  <text x="60" y="520" font-family="Arial Narrow, Arial, sans-serif" font-size="132" font-weight="700" fill="#f4f2ed" letter-spacing="-2">ИЗ КИТАЯ</text>
  <rect x="64" y="560" width="300" height="6" fill="#e8401c"/>
  <text x="1136" y="580" text-anchor="end" font-family="Consolas, monospace" font-size="20" letter-spacing="2" fill="#f4f2ed">ВИДЕОСОЗВОН ПЕРЕД ОПЛАТОЙ</text>
</svg>`);
await sharp(base).composite([{ input: overlay }]).jpeg({ quality: 82, mozjpeg: true }).toFile(path.join(ROOT, 'src/app/opengraph-image.jpg'));
console.log('ok');
