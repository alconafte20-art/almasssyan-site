'use client';

import { useEffect, useRef, useState } from 'react';
import { site } from '@/content/site';
import { gsap, useGsap } from '@/lib/gsap';
import { Reveal } from '@/components/motion/Reveal';
import { RADAR_SIZE as SIZE, type RadarPoint } from '@/lib/radar';
import styles from './Radar.module.css';

const NBSP = String.fromCharCode(160);
const fmtKm = (km: number) => `${String(km).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP)}${NBSP}км`;

type Props = {
  index?: string;
  points: RadarPoint[];
  rings: { km: number; r: number }[];
  sweepPath: string;
};

export function Radar({ index = '04', points, rings, sweepPath }: Props) {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState<string | null>(null);
  const [auto, setAuto] = useState(true);
  const [live, setLive] = useState(false);
  const activePoint = points.find((p) => p.code === active) ?? null;

  useGsap(root, ({ reduced }) => {
    const el = root.current;
    if (!el) return;
    const q = gsap.utils.selector(el);
    if (reduced) {
      setLive(true);
      return;
    }

    const ringEls = q('[data-ring]');
    const routes = q('[data-route]');
    const dots = q('[data-dot]');
    const sweep = q('[data-sweep]');

    routes.forEach((p) => {
      const len = (p as unknown as SVGPathElement).getTotalLength();
      gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
    });
    gsap.set(dots, { scale: 0, transformOrigin: '50% 50%' });
    gsap.set(ringEls, { scale: 0, transformOrigin: '50% 50%', opacity: 0 });
    gsap.set(sweep, { rotation: -90, svgOrigin: '0 0', opacity: 0 });

    const tl = gsap.timeline({
      scrollTrigger: { trigger: q('[data-scope]')[0], start: 'top 68%', once: true },
      onComplete: () => setLive(true),
    });
    tl.to(ringEls, { scale: 1, opacity: 1, duration: 1.6, stagger: 0.09, ease: 'out' }, 0)
      .to(sweep, { opacity: 1, duration: 0.4 }, 0.3)
      .to(sweep, { rotation: 270, duration: 3.2, ease: 'power1.inOut' }, 0.3)
      .to(sweep, { opacity: 0, duration: 0.6 }, 3.1);

    // луч идёт по кругу — страны «загораются» в порядке азимута
    points.forEach((p, i) => {
      const at = 0.3 + (p.bearing / 360) * 3.2;
      tl.to(routes[i], { strokeDashoffset: 0, duration: 1.1, ease: 'inOut' }, at).to(
        dots[i],
        { scale: 1, duration: 0.7, ease: 'back.out(2.4)' },
        at + 0.35,
      );
    });
  });

  // в покое подсветка сама «обходит» страны
  useEffect(() => {
    if (!live || !auto) return;
    let i = -1;
    const tick = () => {
      i = (i + 1) % points.length;
      setActive(points[i].code);
    };
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 1800);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, [live, auto, points]);

  const pick = (code: string) => {
    setAuto(false);
    setActive(code);
  };

  const { geography } = site;

  return (
    <section ref={root} className={`section ${styles.radar}`} data-theme="ink" aria-labelledby="radar-title">
      <div className={`container grid ${styles.grid}`}>
        <header className={styles.head}>
          <p className="mono">
            <span className="accent">{index}</span> — {geography.label}
          </p>
          <h2 id="radar-title" className={`display ${styles.title}`}>
            <Reveal as="span" variant="lines" className={styles.titleLine}>
              {geography.title}
            </Reveal>
            <Reveal as="span" variant="lines" delay={0.1} className={`${styles.titleLine} ${styles.titleAccent}`}>
              {geography.titleAccent}
            </Reveal>
          </h2>
          <p className={`${styles.text} muted`}>{geography.text}</p>

          <ul className={`${styles.list} mono`} onPointerLeave={() => setAuto(true)}>
            {points.map((p) => (
              <li key={p.code}>
                <button
                  type="button"
                  className={`${styles.country} ${active === p.code ? styles.countryOn : ''}`}
                  onPointerEnter={(e) => e.pointerType === 'mouse' && pick(p.code)}
                  onFocus={() => pick(p.code)}
                  onClick={() => pick(p.code)}
                  aria-pressed={active === p.code}
                >
                  <span className={styles.code}>{p.code}</span>
                  <span>{p.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </header>

        <div className={styles.scope} data-scope>
          <svg
            viewBox="-500 -500 1000 1000"
            className={styles.svg}
            role="img"
            aria-label={`Схема: ${points.length} стран доставки вокруг Хоргоса`}
          >
            <defs>
              <linearGradient id="rd-sweep" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#fff4e0" stopOpacity="0.9" />
                <stop offset="1" stopColor="#fff4e0" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* кольца расстояний */}
            {rings.map((ring) => (
              <g key={ring.km}>
                <circle data-ring r={ring.r} className={styles.ring} />
                <text x={6} y={-ring.r - 7} className={styles.ringLabel}>
                  {fmtKm(ring.km)}
                </text>
              </g>
            ))}
            <path d="M-470 0H470M0-470V470" className={styles.cross} />
            <text x={0} y={-478} textAnchor="middle" className={styles.north}>
              N
            </text>

            {/* луч радара */}
            <g data-sweep>
              <path d={`M0 0L${SIZE} 0`} stroke="url(#rd-sweep)" strokeWidth="2" />
              <path d={sweepPath} fill="url(#rd-sweep)" opacity="0.07" />
            </g>

            {/* маршруты и точки */}
            {points.map((p) => (
              <g key={p.code} className={active === p.code ? styles.on : undefined}>
                <path data-route d={`M0 0L${p.x} ${p.y}`} className={styles.route} />
                <g transform={`translate(${p.x} ${p.y})`}>
                  <circle data-dot r="5" className={styles.dot} />
                  {/* увеличенная зона наведения */}
                  <circle r="16" fill="transparent" onPointerEnter={() => pick(p.code)} />
                </g>
              </g>
            ))}

            {/* Хоргос */}
            <circle r="26" className={styles.homePulse} />
            <circle r="7" className={styles.home} />

            {/* подпись активной страны */}
            {activePoint && (
              <g
                transform={`translate(${activePoint.x} ${activePoint.y})`}
                className={styles.tag}
                textAnchor={activePoint.x > 180 ? 'end' : 'start'}
              >
                <text x={activePoint.x > 180 ? -14 : 14} y={-12} className={styles.tagName}>
                  {activePoint.city}
                </text>
                <text x={activePoint.x > 180 ? -14 : 14} y={8} className={styles.tagKm}>
                  ≈ {fmtKm(activePoint.km)}
                </text>
              </g>
            )}
          </svg>
          <p className={`${styles.homeLabel} mono`}>
            <span className={styles.homeMark} aria-hidden="true" />
            {site.place.city} · {site.place.cityZh}
          </p>
        </div>
      </div>
    </section>
  );
}
