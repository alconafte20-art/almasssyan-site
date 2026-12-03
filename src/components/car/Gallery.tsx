'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import type { Photo } from '@/lib/cars';
import { gsap, useGsap } from '@/lib/gsap';
import { useLenis } from '@/components/core/SmoothScroll';
import { PhotoPlaceholder } from '@/components/catalog/PhotoPlaceholder';
import styles from './Gallery.module.css';

/**
 * Галерея автомобиля.
 * Десктоп: большой кадр со сменой «шторкой» + лента миниатюр, стрелки клавиатуры.
 * Смартфон: свайп-лента со scroll-snap и счётчиком.
 * Клик по кадру — полноэкранный просмотр.
 */
export function Gallery({ photos, title }: { photos: Photo[]; title: string }) {
  const [index, setIndex] = useState(0);
  const [full, setFull] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const prev = useRef(0);
  const lenis = useLenis();
  const count = photos.length;

  const go = useCallback((i: number) => setIndex(((i % count) + count) % count), [count]);

  // смена кадра: новый кадр открывается диагональной шторкой, старый уходит вглубь
  useGsap(
    stage,
    ({ reduced }) => {
      const el = stage.current;
      if (!el || reduced) {
        prev.current = index;
        return;
      }
      const frames = el.querySelectorAll<HTMLElement>('[data-frame]');
      const next = frames[index];
      const old = frames[prev.current];
      if (!next || next === old) return;
      const dir = index > prev.current ? 1 : -1;
      gsap.set(frames, { zIndex: 0 });
      gsap.set(old, { zIndex: 1 });
      gsap.set(next, { zIndex: 2, autoAlpha: 1 });
      gsap.fromTo(
        next,
        { clipPath: dir > 0 ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)' },
        { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.95, ease: 'inOut' },
      );
      gsap.fromTo(next.querySelector('[data-main]'), { scale: 1.18, xPercent: 6 * dir }, { scale: 1, xPercent: 0, duration: 1.3, ease: 'out' });
      gsap.to(old.querySelector('[data-main]'), { scale: 1.06, xPercent: -5 * dir, duration: 0.95, ease: 'inOut' });
      prev.current = index;
    },
    [index],
  );

  // миниатюра активного кадра всегда видна
  useEffect(() => {
    const thumb = strip.current?.children[index] as HTMLElement | undefined;
    thumb?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }, [index]);

  // клавиатура
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const within = root.current?.contains(document.activeElement) || full;
      if (!within) return;
      if (e.key === 'ArrowRight') go(index + 1);
      else if (e.key === 'ArrowLeft') go(index - 1);
      else if (e.key === 'Escape') setFull(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, full, go]);

  useEffect(() => {
    if (full) lenis?.stop();
    else lenis?.start();
    document.documentElement.classList.toggle('lightbox-open', full);
  }, [full, lenis]);

  // мобильная лента: индекс по прокрутке
  const onSwipeScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    if (i !== index) setIndex(i);
  };

  if (!count) {
    return (
      <div className={styles.empty}>
        <PhotoPlaceholder title={title} />
      </div>
    );
  }

  return (
    <div ref={root} className={styles.gallery}>
      {/* ---------- десктоп ---------- */}
      <div className={styles.desktop}>
        <div ref={stage} className={styles.stage}>
          {photos.map((p, i) => (
            <button
              key={p.src}
              type="button"
              data-frame
              className={styles.frame}
              style={{ visibility: i === 0 ? 'visible' : 'hidden', zIndex: i === 0 ? 2 : 0 }}
              onClick={() => setFull(true)}
              aria-label={`Открыть фото ${i + 1} из ${count} на весь экран`}
              tabIndex={i === index ? 0 : -1}
            >
              {p.h > p.w && (
                <Image src={p.src} alt="" fill sizes="(max-width: 1100px) 100vw, 64vw" quality={85} loading="lazy" className={styles.backdrop} />
              )}
              <Image
                src={p.src}
                alt={`${title} — фото ${i + 1}`}
                data-main
                fill
                sizes="(max-width: 1100px) 100vw, 64vw"
                quality={85}
                preload={i === 0}
                loading={i === 0 ? undefined : 'lazy'}
                className={p.h > p.w ? styles.contain : styles.cover}
              />
            </button>
          ))}
          <div className={styles.controls}>
            <button type="button" onClick={() => go(index - 1)} aria-label="Предыдущее фото" className={styles.arrow}>
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true">
                <path d="M20 12H5M11 5.5 4.5 12 11 18.5" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            </button>
            <span className={`mono tnum ${styles.counter}`} aria-live="polite">
              {String(index + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
            </span>
            <button type="button" onClick={() => go(index + 1)} aria-label="Следующее фото" className={styles.arrow}>
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true">
                <path d="M4 12h15M13 5.5 19.5 12 13 18.5" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            </button>
          </div>
        </div>

        <div ref={strip} className={styles.strip} role="tablist" aria-label="Фотографии">
          {photos.map((p, i) => (
            <button
              key={p.src}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`Фото ${i + 1}`}
              className={`${styles.thumb} ${i === index ? styles.thumbOn : ''}`}
              onClick={() => go(i)}
            >
              <Image src={p.src} alt="" fill sizes="160px" quality={60} className={styles.cover} />
            </button>
          ))}
        </div>
      </div>

      {/* ---------- смартфон ---------- */}
      <div className={styles.mobile}>
        <div className={styles.swipe} onScroll={onSwipeScroll}>
          {photos.map((p, i) => (
            <button key={p.src} type="button" className={styles.slide} onClick={() => setFull(true)} aria-label={`Фото ${i + 1} из ${count}`}>
              {p.h > p.w && <Image src={p.src} alt="" fill sizes="100vw" quality={75} loading="lazy" className={styles.backdrop} />}
              <Image
                src={p.src}
                alt={`${title} — фото ${i + 1}`}
                fill
                sizes="100vw"
                quality={75}
                preload={i === 0}
                loading={i === 0 ? undefined : 'lazy'}
                className={p.h > p.w ? styles.contain : styles.cover}
              />
            </button>
          ))}
        </div>
        <div className={styles.dots} aria-hidden="true">
          {photos.map((p, i) => (
            <i key={p.src} className={i === index ? styles.dotOn : ''} />
          ))}
        </div>
        <span className={`mono tnum ${styles.mCounter}`}>
          {index + 1} / {count}
        </span>
      </div>

      {/* ---------- полноэкранный просмотр ---------- */}
      {full &&
        createPortal(
        <div className={styles.lightbox} role="dialog" aria-modal="true" aria-label={`${title}: фото ${index + 1} из ${count}`}>
          <button type="button" className={styles.lbClose} onClick={() => setFull(false)} autoFocus>
            <span className="mono">Закрыть</span>
          </button>
          <div className={styles.lbImage}>
            <Image src={photos[index].src} alt={`${title} — фото ${index + 1}`} fill sizes="100vw" quality={85} className={styles.contain} />
          </div>
          <div className={styles.lbBar}>
            <button type="button" onClick={() => go(index - 1)} className={styles.arrow} aria-label="Предыдущее фото">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true">
                <path d="M20 12H5M11 5.5 4.5 12 11 18.5" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            </button>
            <span className="mono tnum">
              {String(index + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
            </span>
            <button type="button" onClick={() => go(index + 1)} className={styles.arrow} aria-label="Следующее фото">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true">
                <path d="M4 12h15M13 5.5 19.5 12 13 18.5" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            </button>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
