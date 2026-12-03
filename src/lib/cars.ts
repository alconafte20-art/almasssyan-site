import raw from '@/content/cars.json';

export type Currency = 'USD' | 'CNY';
export type Price = { amount: number; currency: Currency; from?: boolean };
export type Powertrain = 'ice' | 'hybrid' | 'ev';
export type Condition = 'new' | 'used' | 'unknown';
export type Photo = { src: string; w: number; h: number };

export type Car = {
  id: number;
  slug: string;
  brand: string;
  model: string;
  title: string;
  year: number | null;
  /** месяц и год выпуска, «10.2023» */
  produced: string | null;
  condition: Condition;
  mileageKm: number | null;
  mileageNote: string | null;
  colorExterior: string | null;
  colorInterior: string | null;
  price: Price | null;
  variants: { label: string; year: number | null; price: Price }[];
  powertrain: Powertrain | null;
  specs: { label: string; value: string }[];
  features: string[];
  /** то, что продавец сам раскрывает о состоянии */
  notes: string[];
  status: string[];
  photos: Photo[];
  postedAt: string | null;
  source: string;
  hidden?: boolean;
};

const all = (raw as unknown as Car[]).filter((c) => !c.hidden);

export const cars: Car[] = all;

export function getCar(slug: string) {
  return all.find((c) => c.slug === slug);
}
export function getCarById(id: number) {
  return all.find((c) => c.id === id);
}

const nbsp = ' ';
const group = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, nbsp);

export function formatPrice(price: Price | null, opts: { short?: boolean } = {}) {
  if (!price) return 'Цена по запросу';
  const sign = price.currency === 'USD' ? '$' : '¥';
  const value = `${group(price.amount)}${nbsp}${sign}`;
  return price.from && !opts.short ? `от${nbsp}${value}` : value;
}

export function formatMileage(car: Pick<Car, 'mileageKm' | 'mileageNote' | 'condition'>) {
  if (car.mileageKm === 0) return 'Без пробега';
  if (car.mileageKm) return `${group(car.mileageKm)}${nbsp}км`;
  if (car.mileageNote && !/уточня/i.test(car.mileageNote)) return 'С пробегом';
  return 'Пробег уточняется';
}

export const powertrainLabel: Record<Powertrain, string> = {
  ice: 'ДВС',
  hybrid: 'Гибрид',
  ev: 'Электро',
};

export const conditionLabel: Record<Condition, string> = {
  new: 'Новый',
  used: 'С пробегом',
  unknown: 'Уточняется',
};

export function formatDate(iso: string | null) {
  if (!iso) return null;
  // без Intl/Date-now: дата поста фиксирована, форматируем вручную (стабильно при пререндере)
  const [y, m, d] = iso.slice(0, 10).split('-');
  return `${d}.${m}.${y}`;
}

export function brandsWithCount(list: Car[] = all) {
  const map = new Map<string, number>();
  for (const c of list) map.set(c.brand, (map.get(c.brand) ?? 0) + 1);
  return [...map.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([brand, count]) => ({ brand, count }));
}

/** Текст для WhatsApp по конкретной машине */
export function carWaText(car: Car) {
  const parts = [car.title, car.year ? String(car.year) : null, car.price ? formatPrice(car.price).replace(/ /g, ' ') : null]
    .filter(Boolean)
    .join(', ');
  return `Здравствуйте! Интересует ${parts} (объявление №${car.id} с сайта Almasssyan). Ещё в наличии?`;
}

/** Машины для главной: по одной на модель, сначала самые выразительные */
export function featuredCars(limit = 8): Car[] {
  const order = [21879, 21857, 21850, 21820, 21902, 21962, 21838, 22069, 21921, 22276];
  const picked: Car[] = [];
  for (const id of order) {
    const car = getCarById(id);
    if (car && car.photos.length) picked.push(car);
  }
  if (picked.length < limit) {
    for (const car of all) {
      if (picked.length >= limit) break;
      if (car.photos.length && !picked.some((p) => p.title === car.title)) picked.push(car);
    }
  }
  return picked.slice(0, limit);
}

export function similarCars(car: Car, limit = 3): Car[] {
  const others = all.filter((c) => c.id !== car.id && c.photos.length);
  const sameBrand = others.filter((c) => c.brand === car.brand);
  const byPrice = others
    .filter((c) => c.brand !== car.brand && c.price && car.price && c.price.currency === car.price.currency)
    .sort((a, b) => Math.abs(a.price!.amount - car.price!.amount) - Math.abs(b.price!.amount - car.price!.amount));
  return [...sameBrand, ...byPrice].slice(0, limit);
}

/** Примерный цвет для образца по названию цвета из объявления */
export function colorSwatch(name: string | null): string | null {
  if (!name) return null;
  const n = name.toLowerCase();
  const table: [RegExp, string][] = [
    [/угольно|чёрн|черн|тёмн|темн/, '#111214'],
    [/бел|молочн|слонов/, '#ECE8DF'],
    [/серебр/, '#B9BCC0'],
    [/сер/, '#74777C'],
    [/кофе|коричн/, '#5B4131'],
    [/беж/, '#CDB79A'],
    [/оранж/, '#D9651F'],
    [/бордов/, '#6A1E26'],
    [/красн/, '#B3261E'],
    [/мятн/, '#A9D5C7'],
    [/зел/, '#2E5A44'],
    [/син|голуб/, '#1E3F7A'],
    [/сирен|фиолет/, '#B7A6D6'],
    [/песок|sand/, '#B8AC8E'],
  ];
  for (const [re, hex] of table) if (re.test(n)) return hex;
  return null;
}
