'use client';

import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { type Car, type Powertrain, powertrainLabel } from '@/lib/cars';
import { gsap, ScrollTrigger, useGsap } from '@/lib/gsap';
import { site, waLink } from '@/content/site';
import { CarCard } from './CarCard';
import styles from './Catalog.module.css';

type Sort = 'new' | 'price-asc' | 'price-desc' | 'year-desc' | 'mileage-asc';
type Cond = 'all' | 'new' | 'used';
type Budget = 'all' | 'lt15' | '15-25' | '25-40' | 'gt40';

type Filters = {
  q: string;
  brands: string[];
  type: Powertrain | 'all';
  cond: Cond;
  budget: Budget;
  sort: Sort;
};

const DEFAULTS: Filters = { q: '', brands: [], type: 'all', cond: 'all', budget: 'all', sort: 'new' };

const SORTS: { value: Sort; label: string }[] = [
  { value: 'new', label: 'Сначала свежие' },
  { value: 'price-asc', label: 'Дешевле' },
  { value: 'price-desc', label: 'Дороже' },
  { value: 'year-desc', label: 'Год: новее' },
  { value: 'mileage-asc', label: 'Пробег: меньше' },
];
const TYPES: { value: Filters['type']; label: string }[] = [
  { value: 'all', label: 'Все' },
  { value: 'ev', label: powertrainLabel.ev },
  { value: 'hybrid', label: powertrainLabel.hybrid },
  { value: 'ice', label: powertrainLabel.ice },
];
const CONDS: { value: Cond; label: string }[] = [
  { value: 'all', label: 'Любой' },
  { value: 'new', label: 'Без пробега' },
  { value: 'used', label: 'С пробегом' },
];
const BUDGETS: { value: Budget; label: string; test: (usd: number) => boolean }[] = [
  { value: 'all', label: 'Любой', test: () => true },
  { value: 'lt15', label: 'до 15 000 $', test: (v) => v < 15000 },
  { value: '15-25', label: '15–25 тыс. $', test: (v) => v >= 15000 && v < 25000 },
  { value: '25-40', label: '25–40 тыс. $', test: (v) => v >= 25000 && v < 40000 },
  { value: 'gt40', label: 'от 40 000 $', test: (v) => v >= 40000 },
];

function readFilters(params: URLSearchParams): Filters {
  const pick = <T extends string>(v: string | null, list: readonly T[], d: T) => (v && list.includes(v as T) ? (v as T) : d);
  return {
    q: params.get('q') ?? '',
    brands: (params.get('brand') ?? '').split(',').filter(Boolean),
    type: pick(params.get('type'), ['all', 'ev', 'hybrid', 'ice'] as const, 'all'),
    cond: pick(params.get('cond'), ['all', 'new', 'used'] as const, 'all'),
    budget: pick(params.get('budget'), ['all', 'lt15', '15-25', '25-40', 'gt40'] as const, 'all'),
    sort: pick(params.get('sort'), ['new', 'price-asc', 'price-desc', 'year-desc', 'mileage-asc'] as const, 'new'),
  };
}

function toQuery(f: Filters) {
  const p = new URLSearchParams();
  if (f.q.trim()) p.set('q', f.q.trim());
  if (f.brands.length) p.set('brand', f.brands.join(','));
  if (f.type !== 'all') p.set('type', f.type);
  if (f.cond !== 'all') p.set('cond', f.cond);
  if (f.budget !== 'all') p.set('budget', f.budget);
  if (f.sort !== 'new') p.set('sort', f.sort);
  const s = p.toString();
  return s ? `?${s}` : '';
}

const norm = (s: string) => s.toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]+/g, ' ').trim();

/** Поиск понимает и латиницу, и русские названия марок */
const ALIASES: Record<string, string> = {
  бмв: 'bmw',
  ауди: 'audi',
  мерседес: 'mercedes',
  тойота: 'toyota',
  зикр: 'zeekr',
  зекр: 'zeekr',
  сяоми: 'xiaomi',
  ксиаоми: 'xiaomi',
  джили: 'geely',
  вояж: 'voyah',
  войя: 'voyah',
  фольксваген: 'volkswagen',
  шкода: 'skoda',
  шевроле: 'chevrolet',
  мазда: 'mazda',
  хонда: 'honda',
  лисян: 'li auto',
  'ли авто': 'li auto',
  камри: 'camry',
  спринтер: 'sprinter',
};

function matches(car: Car, query: string) {
  if (!query) return true;
  let q = norm(query);
  for (const [ru, en] of Object.entries(ALIASES)) q = q.replace(ru, en);
  const hay = norm(
    [car.title, car.year, car.colorExterior, car.colorInterior, car.powertrain ? powertrainLabel[car.powertrain] : '', ...car.features]
      .filter(Boolean)
      .join(' '),
  );
  return q.split(' ').every((w) => hay.includes(w));
}

const usd = (car: Car) => (car.price?.currency === 'USD' ? car.price.amount : null);

export function Catalog({ cars, brands }: { cars: Car[]; brands: { brand: string; count: number }[] }) {
  const params = useSearchParams();
  const [filters, setFilters] = useState<Filters>(() => readFilters(new URLSearchParams(params.toString())));
  const [sheet, setSheet] = useState(false);
  const deferredQ = useDeferredValue(filters.q);
  const grid = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const first = useRef(true);

  // фильтры -> адресная строка (без перезагрузки и без скачка прокрутки)
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const url = `${window.location.pathname}${toQuery(filters)}`;
    window.history.replaceState(null, '', url);
  }, [filters]);

  // «назад/вперёд» по истории
  useEffect(() => {
    const onPop = () => setFilters(readFilters(new URLSearchParams(window.location.search)));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const list = useMemo(() => {
    const budget = BUDGETS.find((b) => b.value === filters.budget)!;
    const out = cars.filter((car) => {
      if (filters.brands.length && !filters.brands.includes(car.brand)) return false;
      if (filters.type !== 'all' && car.powertrain !== filters.type) return false;
      if (filters.cond === 'new' && car.condition !== 'new') return false;
      if (filters.cond === 'used' && car.condition !== 'used') return false;
      if (filters.budget !== 'all') {
        const v = usd(car);
        if (v === null || !budget.test(v)) return false;
      }
      return matches(car, deferredQ);
    });
    const byPrice = (a: Car, b: Car, dir: 1 | -1) => {
      const va = usd(a);
      const vb = usd(b);
      if (va === null) return 1;
      if (vb === null) return -1;
      return (va - vb) * dir;
    };
    switch (filters.sort) {
      case 'price-asc':
        out.sort((a, b) => byPrice(a, b, 1));
        break;
      case 'price-desc':
        out.sort((a, b) => byPrice(a, b, -1));
        break;
      case 'year-desc':
        out.sort((a, b) => (b.year ?? 0) - (a.year ?? 0) || b.id - a.id);
        break;
      case 'mileage-asc':
        out.sort((a, b) => (a.mileageKm ?? 1e9) - (b.mileageKm ?? 1e9));
        break;
      default:
        out.sort((a, b) => b.id - a.id);
    }
    return out;
  }, [cars, filters.brands, filters.type, filters.cond, filters.budget, filters.sort, deferredQ]);

  const set = useCallback(<K extends keyof Filters>(key: K, value: Filters[K]) => {
    setFilters((f) => ({ ...f, [key]: value }));
  }, []);
  const toggleBrand = (brand: string) =>
    setFilters((f) => ({ ...f, brands: f.brands.includes(brand) ? f.brands.filter((b) => b !== brand) : [...f.brands, brand] }));
  const reset = () => setFilters(DEFAULTS);

  const activeCount =
    filters.brands.length + (filters.type !== 'all' ? 1 : 0) + (filters.cond !== 'all' ? 1 : 0) + (filters.budget !== 'all' ? 1 : 0);

  // появление карточек при каждом изменении выдачи
  const listKey = list.map((c) => c.id).join(',');
  useGsap(
    grid,
    ({ reduced }) => {
      const el = grid.current;
      if (!el) return;
      ScrollTrigger.refresh();
      if (reduced) return;
      const cards = el.querySelectorAll('[data-card]');
      gsap.set(cards, { autoAlpha: 0 });
      ScrollTrigger.batch(cards, {
        start: 'top 92%',
        once: true,
        onEnter: (batch) =>
          gsap.fromTo(batch, { y: 48, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1, stagger: 0.07, ease: 'out', overwrite: true }),
      });
    },
    [listKey],
  );

  useEffect(() => {
    document.documentElement.classList.toggle('sheet-open', sheet);
    return () => document.documentElement.classList.remove('sheet-open');
  }, [sheet]);

  const filtersUi = (
    <>
      <fieldset className={styles.group}>
        <legend className="mono">Марка</legend>
        <div className={styles.chips}>
          {brands.map(({ brand, count }) => (
            <button
              key={brand}
              type="button"
              className={`${styles.chip} ${filters.brands.includes(brand) ? styles.chipOn : ''}`}
              aria-pressed={filters.brands.includes(brand)}
              onClick={() => toggleBrand(brand)}
            >
              {brand}
              <sup className="tnum">{count}</sup>
            </button>
          ))}
        </div>
      </fieldset>

      <Segmented legend="Тип" value={filters.type} options={TYPES} onChange={(v) => set('type', v)} />
      <Segmented legend="Пробег" value={filters.cond} options={CONDS} onChange={(v) => set('cond', v)} />
      <Segmented legend="Бюджет" value={filters.budget} options={BUDGETS} onChange={(v) => set('budget', v)} wrap />
    </>
  );

  return (
    <div ref={root} className={styles.catalog}>
      {/* --------- панель поиска --------- */}
      <div className={styles.bar}>
        <label className={styles.search}>
          <span className="sr-only">Поиск по каталогу</span>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
            <circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="1.5" />
            <path d="m15.5 15.5 5 5" stroke="currentColor" strokeWidth="1.5" />
          </svg>
          <input
            type="search"
            value={filters.q}
            onChange={(e) => set('q', e.target.value)}
            placeholder="Марка, модель, цвет — например, Zeekr или белый"
            enterKeyHint="search"
            autoComplete="off"
          />
          {filters.q && (
            <button type="button" className={`mono ${styles.clear}`} onClick={() => set('q', '')}>
              Очистить
            </button>
          )}
        </label>

        <div className={styles.sort}>
          <label className="mono muted" htmlFor="catalog-sort">
            Сортировка
          </label>
          <select id="catalog-sort" value={filters.sort} onChange={(e) => set('sort', e.target.value as Sort)}>
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        <button type="button" className={`mono ${styles.sheetBtn}`} onClick={() => setSheet(true)} aria-haspopup="dialog">
          Фильтры{activeCount ? ` · ${activeCount}` : ''}
        </button>
      </div>

      <div className={styles.layout}>
        {/* --------- фильтры (десктоп) --------- */}
        <aside className={styles.side} aria-label="Фильтры">
          {filtersUi}
          {activeCount > 0 && (
            <button type="button" className={`mono ${styles.reset}`} onClick={reset}>
              Сбросить фильтры
            </button>
          )}
        </aside>

        {/* --------- выдача --------- */}
        <div className={styles.results}>
          <p className={`mono ${styles.count}`} aria-live="polite">
            Найдено: <b className="tnum">{list.length}</b> из {cars.length}
          </p>

          {list.length ? (
            <div ref={grid} className={styles.grid}>
              {list.map((car, i) => (
                <div key={car.id} data-card className={styles.cell}>
                  <CarCard car={car} priority={i < 3} />
                </div>
              ))}
            </div>
          ) : (
            <div className={styles.empty}>
              <p className={`display ${styles.emptyTitle}`}>Такой машины сейчас нет на площадке</p>
              <p className="muted">
                Это не значит, что её нельзя привезти. Напишите, что ищете, — подберём под заказ.
              </p>
              <div className={styles.emptyActions}>
                <a
                  className={`mono ${styles.emptyLink}`}
                  href={waLink(
                    site.contacts.manager.whatsapp,
                    `Здравствуйте! Ищу ${filters.q || 'автомобиль'}${filters.brands.length ? ` (${filters.brands.join(', ')})` : ''}. Можно привезти под заказ?`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Спросить в WhatsApp →
                </a>
                <button type="button" className={`mono ${styles.emptyLink}`} onClick={reset}>
                  Сбросить фильтры
                </button>
              </div>
            </div>
          )}

          <p className={`${styles.note} muted`}>
            {site.legal.priceNote} Цены в юанях (¥) указаны так, как в объявлении.
          </p>
        </div>
      </div>

      {/* --------- фильтры (смартфон): нижний лист --------- */}
      <div className={`${styles.sheet} ${sheet ? styles.sheetOpen : ''}`} role="dialog" aria-modal="true" aria-label="Фильтры" inert={!sheet}>
        <button type="button" className={styles.scrim} aria-label="Закрыть фильтры" onClick={() => setSheet(false)} tabIndex={-1} />
        <div className={styles.sheetPanel} data-lenis-prevent>
          <div className={styles.sheetHead}>
            <p className="display">Фильтры</p>
            <button type="button" className="mono" onClick={() => setSheet(false)}>
              Закрыть
            </button>
          </div>
          <div className={styles.sheetBody}>{filtersUi}</div>
          <div className={styles.sheetFoot}>
            <button type="button" className={`mono ${styles.sheetReset}`} onClick={reset} disabled={!activeCount}>
              Сбросить
            </button>
            <button type="button" className={`mono ${styles.sheetApply}`} onClick={() => setSheet(false)}>
              Показать {list.length}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Segmented<T extends string>({
  legend,
  value,
  options,
  onChange,
  wrap,
}: {
  legend: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  wrap?: boolean;
}) {
  return (
    <fieldset className={styles.group}>
      <legend className="mono">{legend}</legend>
      <div className={`${styles.seg} ${wrap ? styles.segWrap : ''}`}>
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            className={`${styles.segBtn} ${value === o.value ? styles.segOn : ''}`}
            aria-pressed={value === o.value}
            onClick={() => onChange(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** Статичная выдача для первой отрисовки (до чтения параметров адреса) */
export function CatalogFallback({ cars }: { cars: Car[] }) {
  return (
    <div className={styles.catalog}>
      <div className={styles.bar}>
        <div className={styles.search}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
            <circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="1.5" />
            <path d="m15.5 15.5 5 5" stroke="currentColor" strokeWidth="1.5" />
          </svg>
          <input type="search" disabled placeholder="Марка, модель, цвет — например, Zeekr или белый" aria-label="Поиск по каталогу" />
        </div>
      </div>
      <div className={styles.layout}>
        <aside className={styles.side} aria-hidden="true" />
        <div className={styles.results}>
          <p className={`mono ${styles.count}`}>
            Найдено: <b className="tnum">{cars.length}</b> из {cars.length}
          </p>
          <div className={styles.grid}>
            {cars.map((car, i) => (
              <div key={car.id} className={styles.cell}>
                <CarCard car={car} priority={i < 3} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
