'use client';

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import Lenis from 'lenis';
import { gsap, ScrollTrigger, registerGsap } from '@/lib/gsap';

const LenisContext = createContext<Lenis | null>(null);

/** Экземпляр Lenis (null при prefers-reduced-motion — тогда работает нативный скролл) */
export function useLenis() {
  return useContext(LenisContext);
}

/** Прокрутка наверх с учётом Lenis */
export function scrollToTop(lenis: Lenis | null) {
  if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
  else window.scrollTo(0, 0);
}

export function SmoothScroll({ children }: { children: ReactNode }) {
  const [lenis, setLenis] = useState<Lenis | null>(null);
  const raf = useRef<((time: number) => void) | null>(null);

  useEffect(() => {
    registerGsap();
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reduce.matches) return;

    const instance = new Lenis({
      lerp: 0.1,
      wheelMultiplier: 1,
      smoothWheel: true,
      autoRaf: false,
      anchors: true,
    });
    instance.on('scroll', ScrollTrigger.update);
    raf.current = (time: number) => instance.raf(time * 1000);
    gsap.ticker.add(raf.current);
    gsap.ticker.lagSmoothing(0);
    // отдаём экземпляр потребителям в следующем кадре, когда Lenis уже подключён к тикеру
    const publish = requestAnimationFrame(() => setLenis(instance));

    // шрифты и картинки меняют высоту страницы — пересчитываем триггеры
    const refresh = () => ScrollTrigger.refresh();
    document.fonts?.ready.then(refresh).catch(() => {});
    window.addEventListener('load', refresh);

    return () => {
      cancelAnimationFrame(publish);
      window.removeEventListener('load', refresh);
      if (raf.current) gsap.ticker.remove(raf.current);
      instance.destroy();
      setLenis(null);
    };
  }, []);

  return <LenisContext.Provider value={lenis}>{children}</LenisContext.Provider>;
}
