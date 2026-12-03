'use client';

import {
  createContext,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useRef,
  type ComponentProps,
  type ReactNode,
} from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { gsap, ScrollTrigger, registerGsap } from '@/lib/gsap';
import { scrollToTop, useLenis } from './SmoothScroll';
import styles from './Transition.module.css';

type Ctx = { navigate: (href: string) => void };
const TransitionContext = createContext<Ctx>({ navigate: () => {} });

export function usePageTransition() {
  return useContext(TransitionContext);
}

/**
 * Переход между страницами: тёмная шторка со световой кромкой поднимается снизу,
 * под ней меняется страница, шторка уходит вверх.
 */
export function TransitionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const lenis = useLenis();
  const curtain = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const state = useRef<{ busy: boolean; target: string | null; failsafe: number | null }>({
    busy: false,
    target: null,
    failsafe: null,
  });
  const lenisRef = useRef(lenis);
  useEffect(() => {
    lenisRef.current = lenis;
  }, [lenis]);

  const reveal = useCallback(() => {
    const el = curtain.current;
    const s = state.current;
    if (!el || !s.busy) return;
    if (s.failsafe) window.clearTimeout(s.failsafe);
    s.failsafe = null;
    s.target = null;
    scrollToTop(lenisRef.current);
    requestAnimationFrame(() => {
      ScrollTrigger.refresh();
      gsap.to(el, {
        yPercent: -100,
        duration: 0.9,
        ease: 'inOut',
        delay: 0.08,
        onComplete: () => {
          gsap.set(el, { yPercent: 100, visibility: 'hidden' });
          s.busy = false;
          lenisRef.current?.start();
          document.documentElement.classList.remove('is-transitioning');
        },
      });
    });
  }, []);

  const navigate = useCallback(
    (href: string) => {
      registerGsap();
      const el = curtain.current;
      const s = state.current;
      const url = new URL(href, window.location.href);
      const same = url.pathname === window.location.pathname && url.search === window.location.search;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (same && url.hash) {
        const target = document.querySelector(url.hash);
        if (target) {
          if (lenisRef.current) lenisRef.current.scrollTo(target as HTMLElement, { offset: -80 });
          else target.scrollIntoView();
        }
        return;
      }
      if (same) {
        if (lenisRef.current) lenisRef.current.scrollTo(0);
        else window.scrollTo({ top: 0 });
        return;
      }
      if (!el || reduced) {
        router.push(href);
        return;
      }
      if (s.busy) return;
      s.busy = true;
      s.target = url.pathname;
      document.documentElement.classList.add('is-transitioning');
      lenisRef.current?.stop();
      router.prefetch(href);

      gsap.set(el, { yPercent: 100, visibility: 'visible' });
      gsap.to(el, {
        yPercent: 0,
        duration: 0.75,
        ease: 'inOut',
        onComplete: () => {
          router.push(href, { scroll: false });
          // если страница уже та же (например, отличается только query) — раскрываем сразу
          if (url.pathname === window.location.pathname) window.setTimeout(reveal, 60);
          s.failsafe = window.setTimeout(reveal, 5000);
        },
      });
    },
    [router, reveal],
  );

  return (
    <TransitionContext.Provider value={{ navigate }}>
      {children}
      <Suspense fallback={null}>
        <PathWatcher state={state} onArrive={reveal} />
      </Suspense>
      <div ref={curtain} className={styles.curtain} aria-hidden="true">
        <span className={styles.edge} />
        <span ref={label} className={`${styles.mark} display`}>
          Almasssyan
        </span>
      </div>
    </TransitionContext.Provider>
  );
}

function PathWatcher({
  state,
  onArrive,
}: {
  state: React.RefObject<{ busy: boolean; target: string | null; failsafe: number | null }>;
  onArrive: () => void;
}) {
  const pathname = usePathname();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (state.current.busy) onArrive();
    else {
      // навигация кнопками «назад/вперёд» — просто пересчитать триггеры
      requestAnimationFrame(() => ScrollTrigger.refresh());
    }
  }, [pathname, onArrive, state]);
  return null;
}

type TLinkProps = ComponentProps<typeof Link>;

/** Ссылка с анимированным переходом. Внешние ссылки и ctrl/cmd-клики работают как обычно. */
export function TLink({ href, onNavigate, children, ...rest }: TLinkProps) {
  const { navigate } = usePageTransition();
  const to = typeof href === 'string' ? href : (href.pathname ?? '') + (href.search ?? '') + (href.hash ?? '');
  return (
    <Link
      href={href}
      onNavigate={(e) => {
        onNavigate?.(e);
        e.preventDefault();
        navigate(to);
      }}
      {...rest}
    >
      {children}
    </Link>
  );
}
