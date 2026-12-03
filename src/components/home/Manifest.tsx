'use client';

import { useRef } from 'react';
import { site } from '@/content/site';
import { gsap, useGsap } from '@/lib/gsap';
import styles from './Manifest.module.css';

type Stat = { value: number; suffix?: string; label: string };

/** Разбор «слово [акцент], слово» на токены; знаки препинания после скобки прилипают к слову */
function tokenize(text: string) {
  const out: { word: string; accent: boolean; tail?: string }[] = [];
  const re = /\[([^\]]+)\]([^\s[]*)|([^\s[\]]+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m[1]) {
      const words = m[1].split(/\s+/);
      words.forEach((w, i) => out.push({ word: w, accent: true, tail: i === words.length - 1 ? m![2] : undefined }));
    } else out.push({ word: m[3], accent: false });
  }
  return out;
}

export function Manifest({ stats }: { stats: Stat[] }) {
  const root = useRef<HTMLElement>(null);
  const words = tokenize(site.manifest.text);

  useGsap(root, ({ reduced }) => {
    const el = root.current;
    if (!el || reduced) return;
    const q = gsap.utils.selector(el);

    // Текст «проявляется» по словам вместе с прокруткой
    gsap.fromTo(
      q('[data-word]'),
      { opacity: 0.13 },
      {
        opacity: 1,
        ease: 'none',
        stagger: 0.5,
        scrollTrigger: { trigger: q('[data-text]')[0], start: 'top 82%', end: 'bottom 48%', scrub: 0.5 },
      },
    );

    // Счётчики
    q('[data-count]').forEach((node) => {
      const target = Number((node as HTMLElement).dataset.count);
      const obj = { v: 0 };
      gsap.to(obj, {
        v: target,
        duration: 1.8,
        ease: 'power3.out',
        scrollTrigger: { trigger: node, start: 'top 90%', once: true },
        onUpdate: () => {
          node.textContent = String(Math.round(obj.v));
        },
      });
    });
    gsap.from(q('[data-stat]'), {
      y: 40,
      autoAlpha: 0,
      duration: 1.1,
      stagger: 0.1,
      scrollTrigger: { trigger: q('[data-stats]')[0], start: 'top 88%', once: true },
    });
    gsap.from(q('[data-rule]'), {
      scaleX: 0,
      transformOrigin: 'left center',
      duration: 1.5,
      ease: 'inOut',
      scrollTrigger: { trigger: q('[data-stats]')[0], start: 'top 90%', once: true },
    });
  });

  return (
    <section ref={root} className={`section ${styles.manifest}`} data-theme="paper" aria-labelledby="manifest-label">
      <div className={`container grid ${styles.grid}`}>
        <div className={styles.side}>
          <p id="manifest-label" className="mono">
            <span className="accent">01</span> — {site.manifest.label}
          </p>
          <p className={`mono muted ${styles.coords}`}>
            {site.place.cityZh}
            <br />
            {site.place.coordsLabel}
          </p>
        </div>

        <p className={`${styles.text} display`} data-text>
          {words.map((w, i) => (
            <span key={i} data-word>
              {w.accent ? <span className={styles.accent}>{w.word}</span> : w.word}
              {w.tail}{' '}
            </span>
          ))}
        </p>

        <div className={styles.stats} data-stats>
          <span className={styles.rule} data-rule aria-hidden="true" />
          {stats.map((s) => (
            <div key={s.label} className={styles.stat} data-stat>
              <p className={`${styles.num} display tnum`}>
                <span data-count={s.value}>{s.value}</span>
                {s.suffix}
              </p>
              <p className="mono muted">{s.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
