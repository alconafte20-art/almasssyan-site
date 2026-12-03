'use client';

import { useState } from 'react';
import { type Car, colorSwatch, conditionLabel, formatDate, formatMileage, formatPrice, powertrainLabel } from '@/lib/cars';
import { Stamp } from '@/components/ui/Stamp';
import { Odometer } from './Odometer';
import styles from './CarSpecs.module.css';

type Tab = 'passport' | 'equipment' | 'state';

/**
 * «Паспорт автомобиля» — характеристики, оформленные как экспортная декларация.
 * Вкладки: паспорт / оснащение / состояние. Строки подсвечиваются при наведении,
 * пробег — механический одометр, цвета — образцы.
 */
export function CarSpecs({ car }: { car: Car }) {
  const [tab, setTab] = useState<Tab>('passport');

  const rows: { label: string; value: React.ReactNode; key: string }[] = [
    { key: 'brand', label: 'Марка', value: car.brand },
    { key: 'model', label: 'Модель', value: car.model || '—' },
    car.year ? { key: 'year', label: car.produced ? 'Выпуск' : 'Год', value: car.produced ?? car.year } : null,
    { key: 'cond', label: 'Состояние', value: conditionLabel[car.condition] },
    car.powertrain ? { key: 'pt', label: 'Силовая установка', value: powertrainLabel[car.powertrain] } : null,
    ...car.specs.map((s, i) => ({ key: `spec-${i}`, label: s.label, value: s.value })),
    car.colorExterior ? { key: 'ext', label: 'Цвет кузова', value: <Swatch name={car.colorExterior} /> } : null,
    car.colorInterior ? { key: 'int', label: 'Салон', value: <Swatch name={car.colorInterior} /> } : null,
    { key: 'place', label: 'Где стоит', value: 'Хоргос, Китай' },
    { key: 'price', label: 'Цена в объявлении', value: <b>{formatPrice(car.price)}</b> },
  ].filter(Boolean) as { label: string; value: React.ReactNode; key: string }[];

  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: 'passport', label: 'Паспорт' },
    { id: 'equipment', label: 'Оснащение', count: car.features.length },
    { id: 'state', label: 'Состояние', count: car.notes.length + car.status.length },
  ];

  return (
    <div className={styles.doc}>
      <div className={styles.docHead}>
        <div>
          <p className="mono muted">Паспорт автомобиля</p>
          <p className={`mono ${styles.docNo}`}>
            № {car.id}
            {car.postedAt && <> · от {formatDate(car.postedAt)}</>}
          </p>
        </div>
        <div className={styles.tabs} role="tablist" aria-label="Разделы характеристик">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls={`panel-${t.id}`}
              className={`${styles.tab} ${tab === t.id ? styles.tabOn : ''}`}
              onClick={() => setTab(t.id)}
            >
              {t.label}
              {t.count ? <sup className="tnum">{t.count}</sup> : null}
            </button>
          ))}
        </div>
      </div>

      {tab === 'passport' && (
        <div id="panel-passport" role="tabpanel" aria-labelledby="tab-passport" className={styles.panel}>
          <div className={styles.mileage}>
            <p className="mono muted">Пробег</p>
            {car.mileageKm !== null && car.mileageKm > 0 ? (
              <Odometer value={car.mileageKm} />
            ) : (
              <p className={`display ${styles.mileageText}`}>{formatMileage(car)}</p>
            )}
          </div>
          <dl className={styles.rows}>
            {rows.map((r, i) => (
              <div key={r.key} className={styles.row}>
                <dt className="mono">
                  <span className={styles.rowNo}>{String(i + 1).padStart(2, '0')}</span>
                  {r.label}
                </dt>
                <dd>{r.value}</dd>
              </div>
            ))}
          </dl>
          {car.variants.length > 0 && <Variants car={car} />}
        </div>
      )}

      {tab === 'equipment' && (
        <div id="panel-equipment" role="tabpanel" aria-labelledby="tab-equipment" className={styles.panel}>
          {car.features.length ? (
            <ul className={styles.features}>
              {car.features.map((f, i) => (
                <li key={i}>
                  <span className="mono">{String(i + 1).padStart(2, '0')}</span>
                  {f}
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">Подробное оснащение пришлём по запросу — вместе с дополнительными фото.</p>
          )}
          <p className={`mono muted ${styles.source}`}>По тексту объявления компании</p>
        </div>
      )}

      {tab === 'state' && (
        <div id="panel-state" role="tabpanel" aria-labelledby="tab-state" className={styles.panel}>
          <div className={styles.state}>
            {car.notes.length > 0 ? (
              <div className={styles.disclosed}>
                <Stamp top="告知" bottom="Раскрыто" size="sm" />
                <div>
                  <p className="mono muted">Продавец сообщает</p>
                  <ul>
                    {car.notes.map((n) => (
                      <li key={n}>{n}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <p className={styles.clean}>
                В объявлении не указано окрашенных или заменённых деталей. На видеосозвоне покажем машину целиком — спросите про
                любую деталь.
              </p>
            )}
            {car.status.length > 0 && (
              <ul className={styles.statusList}>
                {car.status.map((s) => (
                  <li key={s} className="mono">
                    <span aria-hidden="true">✓</span> {s}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Swatch({ name }: { name: string }) {
  const parts = name.split(/\s*[-–]\s*|\s+и\s+/);
  const hexes = parts.map((p) => colorSwatch(p)).filter(Boolean) as string[];
  const hex = colorSwatch(name);
  return (
    <span className={styles.swatch}>
      {(hexes.length > 1 ? hexes : hex ? [hex] : []).map((h, i) => (
        <i key={i} style={{ background: h }} aria-hidden="true" />
      ))}
      {name}
    </span>
  );
}

function Variants({ car }: { car: Car }) {
  const [active, setActive] = useState(0);
  const years = [...new Set(car.variants.map((v) => v.year))];
  const v = car.variants[active];
  return (
    <div className={styles.variants}>
      <p className="mono muted">Варианты в наличии · выберите</p>
      <div className={styles.variantList} role="radiogroup" aria-label="Варианты автомобиля">
        {years.map((y) => (
          <div key={String(y)} className={styles.variantYear}>
            {y && <span className="mono">{y}</span>}
            {car.variants.map((variant, i) =>
              variant.year === y ? (
                <button
                  key={i}
                  type="button"
                  role="radio"
                  aria-checked={i === active}
                  className={`${styles.variant} ${i === active ? styles.variantOn : ''}`}
                  onClick={() => setActive(i)}
                >
                  <Swatch name={variant.label.split('/')[0].trim()} />
                  <span className="muted">салон {variant.label.split('/')[1]?.trim().toLowerCase()}</span>
                  <b className="tnum">{formatPrice(variant.price)}</b>
                </button>
              ) : null,
            )}
          </div>
        ))}
      </div>
      <p className={styles.variantTotal}>
        <span className="mono muted">Выбрано</span>
        <span className="display tnum">{formatPrice(v.price)}</span>
      </p>
    </div>
  );
}
