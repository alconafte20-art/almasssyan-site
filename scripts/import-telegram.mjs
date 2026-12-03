#!/usr/bin/env node
/**
 * Импорт каталога из публичного Telegram-канала компании (t.me/s/<channel>).
 *
 *   npm run import:telegram            — забрать последние посты и новые фото
 *   npm run import:telegram -- --pages 40   — глубже в историю канала
 *   npm run import:telegram -- --no-photos  — только тексты
 *   npm run import:telegram -- --days 60    — окно «свежих» объявлений (по умолчанию 45 дней)
 *   npm run import:telegram -- --rebuild    — пересобрать cars.json с нуля (ручные правки пропадут)
 *
 * Результат:
 *   src/content/telegram-raw.json   — сырые посты (текст, дата, ссылки на фото)
 *   public/cars/<id>/<n>.jpg        — фотографии объявлений
 *
 * Сами карточки авто собираются из сырых постов в src/lib/cars.ts
 * с учётом ручных правок из src/content/cars.overrides.json.
 */
import { mkdir, writeFile, readFile, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHANNEL = 'almasssyan';
const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const MAX_PAGES = Number(opt('pages', 30));
const WITH_PHOTOS = !flag('no-photos');
const MAX_PHOTOS_PER_POST = Number(opt('max-photos', 10));
const DAYS = Number(opt('days', 45));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const exists = (p) => access(p).then(() => true, () => false);

const decodeEntities = (s) =>
  s
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));

/** HTML текста поста -> обычный текст с переносами строк */
function htmlToText(html) {
  return decodeEntities(
    html
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|blockquote)>/gi, '\n')
      .replace(/<[^>]+>/g, ''),
  )
    .replace(/ /g, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function parsePage(html) {
  const posts = [];
  // каждый пост начинается с data-post="channel/ID"
  const chunks = html.split(/<div class="tgme_widget_message_wrap/).slice(1);
  for (const chunk of chunks) {
    const idMatch = chunk.match(/data-post="[^"/]+\/(\d+)"/);
    if (!idMatch) continue;
    const id = Number(idMatch[1]);

    // Текст: последний блок tgme_widget_message_text (первый может быть цитатой-ответом)
    let text = '';
    const textRe = /<div class="tgme_widget_message_text js-message_text"[^>]*>([\s\S]*?)<\/div>/g;
    let m;
    while ((m = textRe.exec(chunk))) text = m[1];
    text = htmlToText(text);

    const photos = [];
    const photoRe = /tgme_widget_message_photo_wrap[^"]*"[^>]*style="[^"]*background-image:url\('([^']+)'\)/g;
    while ((m = photoRe.exec(chunk))) photos.push(m[1]);
    if (!photos.length) {
      // у видео-постов берём кадр-превью
      const thumb = chunk.match(/tgme_widget_message_video_thumb"[^>]*style="[^"]*background-image:url\('([^']+)'\)/);
      if (thumb) photos.push(thumb[1]);
    }

    const hasVideo = /tgme_widget_message_video_player|<video/.test(chunk);
    const date = (chunk.match(/<time[^>]*datetime="([^"]+)"/) || [])[1] || null;
    const views = (chunk.match(/tgme_widget_message_views">([^<]+)</) || [])[1] || null;

    posts.push({ id, date, views, hasVideo, text, photos });
  }
  return posts;
}

async function fetchPage(before) {
  const url = `https://t.me/s/${CHANNEL}${before ? `?before=${before}` : ''}`;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { 'user-agent': 'Mozilla/5.0 (compatible; catalog-import)', 'accept-language': 'ru' },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (err) {
      if (attempt === 3) throw err;
      await sleep(800 * attempt);
    }
  }
}

async function downloadPhoto(url, file) {
  if (await exists(file)) return 'skip';
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const type = res.headers.get('content-type') || '';
      if (!type.startsWith('image/')) throw new Error(`not an image: ${type}`);
      const buf = Buffer.from(await res.arrayBuffer());
      await writeFile(file, buf);
      return buf.length;
    } catch (err) {
      if (attempt === 3) {
        console.warn(`  ! фото не скачано: ${err.message}`);
        return 'fail';
      }
      await sleep(600 * attempt);
    }
  }
}

/* ------------------------------------------------------------------ */
/*  Разбор текста объявления в карточку автомобиля                      */
/* ------------------------------------------------------------------ */

const BRANDS = [
  ['mercedes-benz', 'Mercedes-Benz'], ['mercedes', 'Mercedes-Benz'], ['li auto', 'Li Auto'], ['land rover', 'Land Rover'],
  ['volkswagen', 'Volkswagen'], ['vw', 'Volkswagen'], ['bmw', 'BMW'], ['audi', 'Audi'], ['skoda', 'Skoda'],
  ['toyota', 'Toyota'], ['lexus', 'Lexus'], ['geely', 'Geely'], ['zeekr', 'Zeekr'], ['xiaomi', 'Xiaomi'],
  ['voyah', 'Voyah'], ['chevrolet', 'Chevrolet'], ['mazda', 'Mazda'], ['honda', 'Honda'], ['byd', 'BYD'],
  ['ford', 'Ford'], ['leapmotor', 'Leapmotor'], ['icar', 'iCar'], ['rox', 'ROX'], ['kia', 'Kia'],
  ['hyundai', 'Hyundai'], ['nissan', 'Nissan'], ['mitsubishi', 'Mitsubishi'], ['changan', 'Changan'],
  ['chery', 'Chery'], ['haval', 'Haval'], ['tank', 'Tank'], ['hongqi', 'Hongqi'], ['lotus', 'Lotus'],
  ['denza', 'Denza'], ['avatr', 'Avatr'], ['lynk & co', 'Lynk & Co'], ['jetour', 'Jetour'], ['exeed', 'Exeed'],
  ['porsche', 'Porsche'], ['tesla', 'Tesla'], ['volvo', 'Volvo'],
];

const EMOJI_RE = /[\p{Extended_Pictographic}\p{Emoji_Presentation}‍️\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}]/gu;
const stripEmoji = (s) => s.replace(EMOJI_RE, '').replace(/[━─]+/g, '').replace(/\s+/g, ' ').trim();
const FIELD_EMOJI = ['🎨', '🛣', '💰', '⚡', '🏎', '✨', '🛋', '🖥', '🔊', '🛠', '⚙', '📅', '💎', '📦', '🛞', '👥', '🛏', '🍽', '🍷', '📺', '❄', '🔋', '🚿', '📏', '💺', '📷', '📍', '🚚', '📄', '🚀', '✅'];

const capitalize = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const tidyColor = (s) =>
  capitalize(
    s
      .replace(/салон/gi, '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase()
      .replace('бардовй', 'бордовый')
      .replace(/черн/g, 'чёрн')
      .replace(/зелен/g, 'зелён')
      .replace(/темн/g, 'тёмн'),
  );

/** Тип силовой установки для моделей, где он однозначен, а в посте не назван */
const MODEL_POWERTRAIN = [
  [/^BMW (X1|320Li)/i, 'ice'], [/^Audi (A3|A3L|A4L|Q3)\b/i, 'ice'], [/^Mercedes-Benz (A180L|Sprinter)/i, 'ice'],
  [/^Geely (Cowboy|Monjaro|Coolray)/i, 'ice'], [/^Zeekr (X|001)\b/i, 'ev'], [/^Xiaomi (YU7|SU7)/i, 'ev'],
  [/^Toyota bZ/i, 'ev'], [/^Li Auto L\d/i, 'hybrid'],
];

function slugify(s) {
  return s
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function parseCar(post) {
  let body = post.text.split(/\n?📱\s?WhatsApp/i)[0];
  // в части постов поля идут в одну строку — разводим по строкам
  for (const e of FIELD_EMOJI) body = body.replaceAll(e, `\n${e}`);
  const lines = body
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => stripEmoji(l).length > 0);
  if (!lines.length) return null;

  // заголовок: первая строка (+ вторая, если там только «| 2026»)
  let head = stripEmoji(lines[0]);
  let rest = lines.slice(1);
  if (rest[0] && /^\|\s*\d{4}/.test(stripEmoji(rest[0]))) {
    head += ' ' + stripEmoji(rest[0]);
    rest = rest.slice(1);
  }
  let [name, yearRaw = ''] = head.split('|').map((s) => s.trim());
  name = name.replace(/\s+/g, ' ').replace(/[!—–-]\s*$/, '').trim();
  const lower = name.toLowerCase();
  const brandEntry = BRANDS.find(([key]) => lower === key || lower.startsWith(key + ' '));
  if (!brandEntry) return null;
  const brand = brandEntry[1];
  let model = name.slice(brandEntry[0].length).trim();
  // «MONJARO» -> «Monjaro», но «AWD», «CX-50», «YU7», «MAX» оставляем
  model = model
    .split(' ')
    .map((w) => (/^[A-ZА-Я]{5,}$/.test(w) ? w[0] + w.slice(1).toLowerCase() : w))
    .join(' ');

  const car = {
    id: post.id,
    slug: '',
    brand,
    model,
    title: `${brand} ${model}`.trim(),
    year: null,
    produced: null,
    condition: 'unknown',
    mileageKm: null,
    mileageNote: null,
    colorExterior: null,
    colorInterior: null,
    price: null,
    variants: [],
    powertrain: null,
    specs: [],
    features: [],
    notes: [],
    status: [],
    photos: [],
    postedAt: post.date,
    source: `https://t.me/${CHANNEL}/${post.id}`,
    hidden: false,
  };

  const setYear = (raw) => {
    const m = raw.match(/(\d{4})\s*\/\s*(\d{1,2})/) || raw.match(/(\d{1,2})\s*\/\s*(\d{4})/);
    if (m) {
      const [y, mo] = m[1].length === 4 ? [m[1], m[2]] : [m[2], m[1]];
      car.year = Number(y);
      car.produced = `${String(mo).padStart(2, '0')}.${y}`;
      return;
    }
    const y = raw.match(/\b(20\d{2})\b/);
    if (y) car.year = Number(y[1]);
  };
  if (yearRaw) setYear(yearRaw);

  const parsePrice = (raw) => {
    const m = raw.match(/([\d][\d\s.,]*)\s*(\$|¥|CHY|CNY|юан)/i);
    if (!m) return null;
    const amount = Number(m[1].replace(/[^\d]/g, ''));
    if (!amount) return null;
    return { amount, currency: m[2] === '$' ? 'USD' : 'CNY' };
  };

  let groupYear = null;
  for (const line of rest) {
    const clean = stripEmoji(line);
    if (/^цвет\s*:|^🎨/i.test(clean) || line.startsWith('🎨')) {
      const value = clean.replace(/^цвет\s*:/i, '').trim();
      if (/уточня/i.test(value) || /цвета в наличии/i.test(value) || !value) continue;
      const [ext, int] = value.split('/').map((s) => tidyColor(s));
      car.colorExterior = ext || null;
      car.colorInterior = int || null;
    } else if (/пробег/i.test(clean) && !/без пробега/i.test(clean)) {
      const value = clean.replace(/^.*?пробег\s*:?/i, '').trim();
      const num = value.match(/[\d][\d\s.,]*/);
      if (num && /\d{3}/.test(num[0].replace(/[^\d]/g, ''))) {
        car.mileageKm = Number(num[0].replace(/[^\d]/g, ''));
        car.condition = 'used';
      } else if (/нов/i.test(value)) {
        car.mileageKm = 0;
        car.condition = 'new';
      } else {
        car.mileageNote = capitalize(value);
        if (/с пробегом/i.test(value)) car.condition = 'used';
      }
    } else if (/без пробега/i.test(clean)) {
      car.mileageKm = 0;
      car.condition = 'new';
      car.status.push('Без пробега');
    } else if (/цена/i.test(clean) && parsePrice(clean)) {
      car.price = parsePrice(clean);
    } else if (/г\.\s?в\./i.test(clean)) {
      // подзаголовок группы вариантов: «BMW X1 288 (2026 г.в.)»
      const y = clean.match(/\b(20\d{2})\b/);
      groupYear = y ? Number(y[1]) : null;
    } else if (/[—–-]\s*[\d][\d\s]*\s*\$/.test(clean) && parsePrice(clean)) {
      // вариант с отдельной ценой: «Белый / чёрный салон — 36 300 $»
      const label = clean.split(/\s[—–-]\s/)[0].split('/').map((x) => tidyColor(x)).join(' / ');
      car.variants.push({ label, year: groupYear, price: parsePrice(clean) });
    } else if (/год выпуска|дата (выпуска|производства)/i.test(clean)) {
      setYear(clean);
    } else if (line.startsWith('🛠')) {
      car.notes.push(capitalize(clean));
    } else if (/отсто/i.test(clean)) {
      car.status.push('Отстоялся 180 дней');
    } else if (/в наличии|хоргос/i.test(clean)) {
      if (!car.status.includes('В наличии в Хоргосе')) car.status.push('В наличии в Хоргосе');
    } else if (/экспорт|готов к отправке/i.test(clean)) {
      if (/документ/i.test(clean)) car.status.push('Экспортные документы готовы');
      else if (!car.status.includes('Готов к экспорту')) car.status.push('Готов к экспорту');
    } else if (/^(привод|двигатель|мощность|коробка|комплектация|длина|вместимость|запас хода)\s*:/i.test(clean)) {
      const [label, ...v] = clean.split(':');
      car.specs.push({ label: capitalize(label.trim()), value: v.join(':').trim() });
    } else if (/коробка передач/i.test(clean)) {
      car.specs.push({ label: 'Коробка передач', value: /МКПП|механ/i.test(clean) ? 'Механическая (МКПП)' : 'Автоматическая (АКПП)' });
    } else if (clean.length > 3 && !/цена|осталось|специальная цена/i.test(clean)) {
      car.features.push(clean.replace(/[.!]+$/, ''));
    }
  }

  const all = post.text.toLowerCase();
  if (/полностью электрич|электрический (автомобиль|кроссовер|лифтбек|suv)|электромотор|электрокроссовер/.test(all)) car.powertrain = 'ev';
  else if (/гибрид/.test(all)) car.powertrain = 'hybrid';
  else if (/двигател|\d[.,]\d\s?t\b|turbo|tsi|мкпп|акпп/i.test(all)) car.powertrain = 'ice';

  if (!car.powertrain) {
    const known = MODEL_POWERTRAIN.find(([re]) => re.test(car.title));
    if (known) car.powertrain = known[1];
  }
  if (car.variants.length) {
    const sorted = [...car.variants].sort((a, b) => a.price.amount - b.price.amount);
    if (!car.price) car.price = { ...sorted[0].price, from: true };
    const years = [...new Set(car.variants.map((v) => v.year).filter(Boolean))].sort();
    if (!car.year && years.length) car.year = years[years.length - 1];
  }

  car.slug = `${slugify(car.title)}${car.year ? '-' + car.year : ''}-${post.id}`;
  return car;
}

/** Размер JPEG без сторонних библиотек (нужен для вёрстки галереи) */
async function jpegSize(file) {
  try {
    const buf = await readFile(file);
    let i = 2;
    while (i < buf.length) {
      if (buf[i] !== 0xff) { i++; continue; }
      const marker = buf[i + 1];
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
        return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
      }
      i += 2 + buf.readUInt16BE(i + 2);
    }
  } catch { /* ignore */ }
  return { w: 0, h: 0 };
}

async function buildCars(posts) {
  const carsFile = path.join(ROOT, 'src', 'content', 'cars.json');
  /** @type {any[]} */
  let cars = [];
  if (!flag('rebuild') && (await exists(carsFile))) {
    try { cars = JSON.parse(await readFile(carsFile, 'utf8')); } catch { cars = []; }
  }
  const known = new Set(cars.map((c) => c.id));
  let added = 0;
  for (const post of posts) {
    if (known.has(post.id)) continue; // ручные правки в cars.json не затираем
    const car = parseCar(post);
    if (!car || (!car.price && !car.variants.length && !/цена/i.test(post.text))) continue;
    for (const src of post.localPhotos ?? []) {
      const { w, h } = await jpegSize(path.join(ROOT, 'public', src));
      if (Math.max(w, h) >= 480) car.photos.push({ src, w, h }); // мелкие превью видео не годятся для сайта
    }
    cars.push(car);
    added += 1;
  }
  cars.sort((a, b) => b.id - a.id);
  await writeFile(carsFile, JSON.stringify(cars, null, 2));
  process.stdout.write(`каталог: ${cars.length} авто (новых: ${added}) -> ${path.relative(ROOT, carsFile)}\n`);
}

async function main() {
  const rawFile = path.join(ROOT, 'src', 'content', 'telegram-raw.json');
  await mkdir(path.dirname(rawFile), { recursive: true });

  /** @type {Map<number, any>} */
  const byId = new Map();
  if (await exists(rawFile)) {
    try {
      const prev = JSON.parse(await readFile(rawFile, 'utf8'));
      for (const p of prev.posts || []) byId.set(p.id, p);
    } catch {
      /* начнём заново */
    }
  }

  let before = null;
  for (let page = 0; page < MAX_PAGES; page++) {
    const html = await fetchPage(before);
    const posts = parsePage(html);
    if (!posts.length) break;
    for (const p of posts) byId.set(p.id, { ...byId.get(p.id), ...p });
    const min = Math.min(...posts.map((p) => p.id));
    process.stdout.write(`страница ${page + 1}: ${posts.length} постов, до #${min}\n`);
    if (before !== null && min >= before) break;
    before = min;
    await sleep(350);
  }

  const posts = [...byId.values()].sort((a, b) => a.id - b.id);

  // в каталог попадают только свежие объявления: последние N дней от самого нового поста
  const newest = Math.max(...posts.map((p) => (p.date ? Date.parse(p.date) : 0)));
  const cutoff = newest - DAYS * 86400000;
  const fresh = posts.filter((p) => p.date && Date.parse(p.date) >= cutoff);
  process.stdout.write(`свежих постов (за ${DAYS} дн.): ${fresh.length} из ${posts.length}\n`);

  if (WITH_PHOTOS) {
    let bytes = 0;
    let files = 0;
    for (const post of fresh) {
      if (!post.photos?.length) continue;
      const dir = path.join(ROOT, 'public', 'cars', String(post.id));
      await mkdir(dir, { recursive: true });
      const local = [];
      const list = post.photos.slice(0, MAX_PHOTOS_PER_POST);
      for (let i = 0; i < list.length; i++) {
        const file = path.join(dir, `${i + 1}.jpg`);
        const result = await downloadPhoto(list[i], file);
        if (result !== 'fail') local.push(`/cars/${post.id}/${i + 1}.jpg`);
        if (typeof result === 'number') {
          bytes += result;
          files += 1;
        }
      }
      post.localPhotos = local;
      if (files && files % 40 === 0) process.stdout.write(`  фото: ${files}, ${(bytes / 1048576).toFixed(1)} МБ\n`);
    }
    process.stdout.write(`фото скачано: ${files} (${(bytes / 1048576).toFixed(1)} МБ)\n`);
  }

  await writeFile(
    rawFile,
    JSON.stringify(
      {
        channel: CHANNEL,
        importedAt: new Date().toISOString(),
        posts: posts.map(({ photos, ...rest }) => ({ ...rest, remotePhotos: photos?.length ?? 0 })),
      },
      null,
      2,
    ),
  );
  process.stdout.write(`готово: ${posts.length} постов -> ${path.relative(ROOT, rawFile)}\n`);

  await buildCars(fresh);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
