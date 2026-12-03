'use client';

import { Fragment, useRef } from 'react';
import { site, waLink, defaultWaText } from '@/content/site';
import { gsap, ScrollTrigger, useGsap } from '@/lib/gsap';
import { Button } from '@/components/ui/Button';
import { TLink } from '@/components/core/Transition';
import { HeroCar } from './HeroCar';
import styles from './Hero.module.css';

export function Hero({ stock }: { stock: number }) {
  const root = useRef<HTMLElement>(null);

  useGsap(root, ({ reduced, hover }) => {
    const el = root.current;
    if (!el) return;
    const q = gsap.utils.selector(el);
    const part = (name: string) => q(`[data-part="${name}"]`);
    const pin = q('[data-pin]')[0] as HTMLElement;
    const wipe = q('[data-wipe]')[0] as HTMLElement;
    const draw = q('[data-draw]')[0] as unknown as SVGPathElement;

    // заголовок и подписи появляются CSS-анимацией сразу при загрузке (не ждут гидратации — быстрый LCP);
    // здесь — «пробуждение» света автомобиля. Класс снимает CSS-страховку, которая иначе показала бы машину сама.
    el.classList.add(styles.live);

    if (reduced) {
      gsap.set(wipe, { display: 'none' });
      return;
    }

    /* ---------- Появление: автомобиль «просыпается» ---------- */
    const len = draw.getTotalLength();
    gsap.set(draw, { strokeDasharray: len, strokeDashoffset: len });
    gsap.set(part('rim'), { opacity: 1 });
    gsap.set(part('bar'), { opacity: 1, scaleX: 0, transformOrigin: '50% 50%' });
    gsap.set(part('flare'), { scaleX: 0.15, transformOrigin: '50% 50%' });

    const intro = gsap.timeline({ delay: 0.2, defaults: { ease: 'out' } });
    intro
      .to(part('bar'), { scaleX: 1, duration: 1.05, ease: 'inOut' }, 0)
      .to(part('bar'), { keyframes: { opacity: [1, 0.25, 1, 0.55, 1] }, duration: 0.42, ease: 'none' }, 0.95)
      .to(part('hot'), { opacity: 1, duration: 0.5 }, 1.05)
      .to(part('bloom'), { opacity: 1, duration: 1.1 }, 1.05)
      .to(part('flare'), { opacity: 1, scaleX: 1, duration: 1.6 }, 1.05)
      .to(part('floor'), { opacity: 1, duration: 1.4 }, 1.15)
      .to(part('body'), { opacity: 1, duration: 1.8, ease: 'power2.out' }, 1.1)
      .to(part('wash'), { opacity: 1, duration: 1.4 }, 1.3)
      .to(draw, { strokeDashoffset: 0, duration: 1.9, ease: 'inOut' }, 1.1)
      .add(() => {
        // «дыхание» света в покое
        gsap.to(part('bloom'), { opacity: 0.78, duration: 2.6, ease: 'sine.inOut', yoyo: true, repeat: -1 });
      });

    /* ---------- Скролл: наезд камеры и световая шторка в следующую секцию ---------- */
    const placeWipe = () => {
      const bar = q('[data-part="bar"]')[0].getBoundingClientRect();
      const box = pin.getBoundingClientRect();
      const y = ((bar.top + bar.height / 2 - box.top) / box.height) * 100;
      gsap.set(wipe, { transformOrigin: `50% ${y}%` });
    };
    placeWipe();
    ScrollTrigger.addEventListener('refreshInit', placeWipe);

    const scroll = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: 0.6 },
    });
    scroll
      .to(q('[data-ui-fade]'), { autoAlpha: 0, duration: 0.22 }, 0)
      .to(q('[data-title]'), { yPercent: -16, duration: 0.8 }, 0)
      .to(q('[data-car]'), { scale: 1.16, yPercent: 3, duration: 1, ease: 'power1.in' }, 0)
      .fromTo(wipe, { scaleY: 0, autoAlpha: 1 }, { scaleY: 1, duration: 0.62, ease: 'power2.in' }, 0.38);

    /* ---------- Параллакс слоёв за курсором ---------- */
    let off: (() => void) | undefined;
    if (hover) {
      const titleX = gsap.quickTo(q('[data-title-inner]'), 'x', { duration: 1.4, ease: 'power3.out' });
      const titleY = gsap.quickTo(q('[data-title-inner]'), 'y', { duration: 1.4, ease: 'power3.out' });
      const carX = gsap.quickTo(q('[data-car-inner]'), 'x', { duration: 1.1, ease: 'power3.out' });
      const carY = gsap.quickTo(q('[data-car-inner]'), 'y', { duration: 1.1, ease: 'power3.out' });
      const move = (e: PointerEvent) => {
        const nx = e.clientX / window.innerWidth - 0.5;
        const ny = e.clientY / window.innerHeight - 0.5;
        titleX(nx * -26);
        titleY(ny * -14);
        carX(nx * 34);
        carY(ny * 12);
      };
      window.addEventListener('pointermove', move, { passive: true });
      off = () => window.removeEventListener('pointermove', move);
    }

    return () => {
      ScrollTrigger.removeEventListener('refreshInit', placeWipe);
      off?.();
    };
  });

  const { hero, place, terms, contacts } = site;

  return (
    <section ref={root} className={styles.hero} data-theme="ink" aria-label="Almasssyan — авто из Китая">
      <div className={styles.pin} data-pin>
        <div className={styles.stage}>
          <h1 className={`${styles.title} display`} data-title>
            <span className={styles.titleInner} data-title-inner>
              {hero.titleLines.map((line) => (
                <Fragment key={line}>
                  <span className={`line-mask ${styles.titleLine}`}>
                    <span data-title-line>{line}</span>
                  </span>{' '}
                </Fragment>
              ))}
            </span>
          </h1>
          <div className={styles.car} data-car>
            <div data-car-inner>
              <HeroCar className={styles.carSvg} />
            </div>
          </div>
        </div>

        <div className={styles.ui} data-ui-fade>
          <p className={`${styles.eyebrow} mono`} data-ui style={{ '--i': 0 } as React.CSSProperties}>
            <span>{hero.eyebrow}</span>
            <span className={styles.eyebrowCoords}>{place.coordsLabel}</span>
          </p>

          <TLink href="/catalog" className={`${styles.stock} mono`} data-ui style={{ '--i': 1 } as React.CSSProperties}>
            <span className={styles.pulse} aria-hidden="true" />
            <span>
              <b className="tnum">{stock}</b> авто в наличии
            </span>
          </TLink>

          <div className={styles.lead}>
            <p className="lead" data-ui style={{ '--i': 2 } as React.CSSProperties}>
              {hero.lead}
            </p>
            <div className={styles.ctas} data-ui style={{ '--i': 3 } as React.CSSProperties}>
              <Button href="/catalog" variant="signal" size="lg" magnetic>
                {hero.ctaPrimary}
              </Button>
              <Button href={waLink(contacts.manager.whatsapp, defaultWaText)} external variant="line" size="lg" arrow={false}>
                {hero.ctaSecondary}
              </Button>
            </div>
          </div>

          <dl className={`${styles.facts} mono`} data-ui style={{ '--i': 4 } as React.CSSProperties}>
            <div>
              <dt>Стран доставки</dt>
              <dd>{terms.countriesClaim}</dd>
            </div>
            <div>
              <dt>Бронь</dt>
              <dd>{terms.reservation}</dd>
            </div>
            <div>
              <dt>Перед оплатой</dt>
              <dd>Видеосозвон</dd>
            </div>
          </dl>

          <p className={`${styles.zh} display`} aria-hidden="true" data-ui style={{ '--i': 5 } as React.CSSProperties}>
            {place.cityZh}
          </p>
        </div>

        <div className={styles.wipe} data-wipe aria-hidden="true" />
      </div>
    </section>
  );
}
