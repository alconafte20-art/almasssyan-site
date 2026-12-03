'use client';

import { useRef } from 'react';
import type { Car } from '@/lib/cars';
import { gsap, useGsap } from '@/lib/gsap';
import { CarCard } from '@/components/catalog/CarCard';
import { TLink } from '@/components/core/Transition';
import styles from './StockRail.module.css';

/**
 * «В наличии» — лента автомобилей. На десктопе секция закрепляется,
 * а вертикальная прокрутка превращается в горизонтальное движение ленты.
 * На смартфоне и при reduced-motion — обычная горизонтальная прокрутка пальцем.
 */
export function StockRail({ cars, total }: { cars: Car[]; total: number }) {
  const root = useRef<HTMLElement>(null);

  useGsap(root, ({ reduced, mobile }) => {
    const el = root.current;
    if (!el || reduced || mobile) return;
    const q = gsap.utils.selector(el);
    const track = q('[data-track]')[0] as HTMLElement;
    const viewport = q('[data-viewport]')[0] as HTMLElement;
    const distance = () => Math.max(0, track.scrollWidth - viewport.clientWidth);

    el.classList.add(styles.pinned);

    const tween = gsap.to(track, {
      x: () => -distance(),
      ease: 'none',
      scrollTrigger: {
        trigger: el,
        start: 'top top',
        end: () => `+=${distance()}`,
        pin: true,
        scrub: 0.8,
        anticipatePin: 1,
        invalidateOnRefresh: true,
      },
    });

    // полоса прогресса
    gsap.fromTo(
      q('[data-progress]'),
      { scaleX: 0 },
      {
        scaleX: 1,
        ease: 'none',
        scrollTrigger: { trigger: el, start: 'top top', end: () => `+=${distance()}`, scrub: 0.8 },
      },
    );

    // фото внутри карточек едут чуть медленнее рамки — глубина
    q('[data-item]').forEach((item) => {
      const frame = item.querySelector('[data-frame]');
      if (!frame) return;
      gsap.fromTo(
        frame,
        { '--shift': '-6%' },
        {
          '--shift': '6%',
          ease: 'none',
          scrollTrigger: { trigger: item, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true },
        },
      );
    });

    return () => el.classList.remove(styles.pinned);
  });

  return (
    <section ref={root} className={styles.rail} data-theme="ink" aria-labelledby="rail-title">
      <div className={styles.viewport} data-viewport>
        <div className={styles.track} data-track>
          <header className={styles.intro}>
            <p className="mono">
              <span className="accent">02</span> — Наличие
            </p>
            <h2 id="rail-title" className={`display ${styles.title}`}>
              Стоят
              <br />
              на площадке
            </h2>
            <p className={`${styles.lead} muted`}>
              Реальные фото из объявлений — без студии и ретуши. Наведите курсор на карточку, чтобы пролистать снимки.
            </p>
          </header>

          {cars.map((car, i) => (
            <div key={car.id} className={styles.item} data-item>
              <CarCard
                car={car}
                variant="rail"
                index={`${String(i + 1).padStart(2, '0')} / ${String(cars.length).padStart(2, '0')}`}
              />
            </div>
          ))}

          <TLink href="/catalog" className={styles.all}>
            <span className="mono muted">Весь каталог</span>
            <span className={`display ${styles.allNum} tnum`}>{total}</span>
            <span className={`display ${styles.allText}`}>
              авто
              <br />в наличии
            </span>
            <span className={styles.allArrow} aria-hidden="true">
              <svg viewBox="0 0 64 64" width="64" height="64" fill="none">
                <path d="M8 32h46M36 14l18 18-18 18" stroke="currentColor" strokeWidth="2" />
              </svg>
            </span>
          </TLink>
        </div>
      </div>
      <div className={styles.progress} aria-hidden="true">
        <span data-progress />
      </div>
    </section>
  );
}
