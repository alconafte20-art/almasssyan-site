'use client';

import { useRef } from 'react';
import { gsap, useGsap } from '@/lib/gsap';
import { formatMileage } from '@/lib/cars';
import styles from './Odometer.module.css';

/** Пробег в виде механического одометра: барабаны докручиваются до значения при появлении */
export function Odometer({ value }: { value: number }) {
  const root = useRef<HTMLSpanElement>(null);
  const digits = String(value).padStart(6, '0').split('');

  useGsap(
    root,
    ({ reduced }) => {
      const el = root.current;
      if (!el || reduced) return;
      const reels = el.querySelectorAll<HTMLElement>('[data-reel]');
      reels.forEach((reel, i) => {
        const d = Number(reel.dataset.reel);
        // каждый барабан делает 1–2 полных оборота и останавливается на своей цифре
        const turns = 10 + d + (reels.length - i > 3 ? 10 : 0);
        gsap.set(reel, { marginTop: 0 });
        gsap.fromTo(
          reel,
          { yPercent: 0 },
          {
            yPercent: (-100 / 30) * turns,
            duration: 1.6 + i * 0.18,
            ease: 'power3.out',
            scrollTrigger: { trigger: el, start: 'top 90%', once: true },
          },
        );
      });
    },
    [value],
  );

  return (
    <span ref={root} className={styles.odo} role="img" aria-label={`${formatMileage({ mileageKm: value, mileageNote: null, condition: 'used' })}`}>
      {digits.map((d, i) => (
        <span key={i} className={`${styles.cell} ${i < digits.length - String(value).length ? styles.lead : ''}`} aria-hidden="true">
          <span className={styles.reel} data-reel={d} style={{ marginTop: `${-(20 + Number(d))}em` }}>
            {Array.from({ length: 30 }, (_, n) => (
              <span key={n}>{n % 10}</span>
            ))}
          </span>
        </span>
      ))}
      <span className={`${styles.unit} mono`} aria-hidden="true">
        км
      </span>
    </span>
  );
}
