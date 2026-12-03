'use client';

import { useRef, useState } from 'react';
import { site } from '@/content/site';
import { gsap, ScrollTrigger, useGsap } from '@/lib/gsap';
import { Reveal } from '@/components/motion/Reveal';
import styles from './Process.module.css';

/**
 * Этапы покупки. Слева закреплён крупный номер шага и шкала прогресса,
 * справа прокручиваются сами шаги — активный подсвечивается.
 */
export function Process({ index = '05' }: { index?: string }) {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const { process } = site;
  const total = process.steps.length;

  useGsap(root, ({ reduced }) => {
    const el = root.current;
    if (!el) return;
    const q = gsap.utils.selector(el);
    const steps = q('[data-step]');

    steps.forEach((step, i) => {
      ScrollTrigger.create({
        trigger: step,
        start: 'top 58%',
        end: 'bottom 58%',
        onToggle: (self) => self.isActive && setActive(i),
      });
    });

    if (reduced) return;
    gsap.fromTo(
      q('[data-bar]'),
      { scaleY: 0 },
      {
        scaleY: 1,
        ease: 'none',
        scrollTrigger: { trigger: q('[data-steps]')[0], start: 'top 58%', end: 'bottom 58%', scrub: 0.4 },
      },
    );
  });

  return (
    <section ref={root} className="section" data-theme="paper" aria-labelledby="process-title">
      <div className={`container grid ${styles.grid}`}>
        <div className={styles.side}>
          <p className="mono">
            <span className="accent">{index}</span> — {process.label}
          </p>
          <Reveal as="h2" variant="lines" className={`display ${styles.title}`} id="process-title">
            {process.title}
          </Reveal>

          <div className={styles.counter} aria-hidden="true">
            <span className={`display tnum ${styles.big}`}>
              <span key={active} className={styles.digit}>
                {String(active + 1).padStart(2, '0')}
              </span>
            </span>
            <span className={`mono muted ${styles.of}`}>/ {String(total).padStart(2, '0')}</span>
          </div>
        </div>

        <div className={styles.steps} data-steps>
          <span className={styles.track} aria-hidden="true">
            <span data-bar />
          </span>
          <ol>
            {process.steps.map((step, i) => (
              <li key={step.title} className={`${styles.step} ${i === active ? styles.stepOn : ''}`} data-step>
                <span className={`mono ${styles.stepNum}`}>{String(i + 1).padStart(2, '0')}</span>
                <h3 className={`display ${styles.stepTitle}`}>{step.title}</h3>
                <p className={styles.stepText}>{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
