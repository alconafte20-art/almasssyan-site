'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import { TLink } from '@/components/core/Transition';
import { type Car, formatMileage, formatPrice, powertrainLabel } from '@/lib/cars';
import { PhotoPlaceholder } from './PhotoPlaceholder';
import styles from './CarCard.module.css';

type Props = {
  car: Car;
  /** порядковая подпись, например «03 / 53» */
  index?: string;
  /** крупная карточка для ленты на главной */
  variant?: 'grid' | 'rail' | 'wide';
  sizes?: string;
  priority?: boolean;
};

const MAX_SCRUB = 5;

/**
 * Карточка автомобиля. На десктопе фото листаются движением курсора по карточке
 * (как раскадровка), на сенсорных экранах — обычная ссылка на страницу авто.
 */
export function CarCard({ car, index, variant = 'grid', sizes, priority }: Props) {
  const photos = car.photos.filter((p) => p.w >= p.h).slice(0, MAX_SCRUB);
  const [active, setActive] = useState(0);
  const [armed, setArmed] = useState(false);
  const frame = useRef<HTMLDivElement>(null);

  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || photos.length < 2) return;
    const r = frame.current?.getBoundingClientRect();
    if (!r) return;
    const t = Math.min(0.999, Math.max(0, (e.clientX - r.left) / r.width));
    setActive(Math.floor(t * photos.length));
  };

  const meta = [car.year, formatMileage(car), car.powertrain ? powertrainLabel[car.powertrain] : null].filter(Boolean);
  const imgSizes =
    sizes ?? (variant === 'grid' ? '(max-width: 760px) 92vw, (max-width: 1100px) 46vw, 31vw' : '(max-width: 760px) 86vw, 42vw');

  return (
    <article className={`${styles.card} ${styles[variant]}`}>
      <TLink href={`/catalog/${car.slug}`} className={styles.link} prefetch={variant !== 'grid' ? true : undefined}>
        <div
          ref={frame}
          className={styles.frame}
          data-frame
          onPointerEnter={(e) => e.pointerType === 'mouse' && setArmed(true)}
          onPointerMove={onMove}
          onPointerLeave={() => setActive(0)}
        >
          {photos.length === 0 ? (
            <PhotoPlaceholder title={car.title} />
          ) : (
            photos.map((p, i) =>
              i === 0 || armed ? (
                <Image
                  key={p.src}
                  src={p.src}
                  alt={i === 0 ? `${car.title}${car.year ? `, ${car.year}` : ''} — фото из объявления` : ''}
                  fill
                  sizes={imgSizes}
                  quality={75}
                  preload={priority && i === 0}
                  loading={priority && i === 0 ? undefined : 'lazy'}
                  className={`${styles.img} ${i === active ? styles.imgActive : ''}`}
                  draggable={false}
                />
              ) : null,
            )
          )}
          {photos.length > 1 && (
            <span className={styles.ticks} aria-hidden="true">
              {photos.map((p, i) => (
                <i key={p.src} className={i === active ? styles.tickOn : ''} />
              ))}
            </span>
          )}
          {index && <span className={`${styles.index} mono`}>{index}</span>}
          {car.condition === 'new' && <span className={`${styles.badge} mono`}>Без пробега</span>}
        </div>

        <div className={styles.body}>
          <p className={`${styles.meta} mono`}>{meta.join(' · ')}</p>
          <h3 className={`${styles.title} display`}>{car.title}</h3>
          <p className={styles.price}>
            <span className="tnum">{formatPrice(car.price)}</span>
            <span className={styles.go} aria-hidden="true">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none">
                <path d="M4 12h15M13 5.5 19.5 12 13 18.5" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            </span>
          </p>
        </div>
      </TLink>
    </article>
  );
}
