'use client';

import { useEffect, useLayoutEffect, type DependencyList, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { CustomEase } from 'gsap/CustomEase';

let registered = false;
export function registerGsap() {
  if (registered || typeof window === 'undefined') return;
  gsap.registerPlugin(ScrollTrigger, SplitText, CustomEase);
  CustomEase.create('out', '0.16, 1, 0.3, 1');
  CustomEase.create('inOut', '0.76, 0, 0.24, 1');
  gsap.defaults({ ease: 'out', duration: 1.1 });
  ScrollTrigger.config({ ignoreMobileResize: true });
  registered = true;
}

const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export type MotionContext = {
  /** пользователь просил уменьшить движение */
  reduced: boolean;
  /** узкий экран / сенсорное устройство */
  mobile: boolean;
  /** есть точный указатель (мышь) */
  hover: boolean;
};

/**
 * Обёртка над gsap.context + matchMedia.
 * Анимации живут внутри scope и полностью снимаются при размонтировании
 * (и при «усыплении» страницы роутером — эффекты там тоже чистятся).
 */
export function useGsap(
  scope: RefObject<HTMLElement | null>,
  setup: (ctx: MotionContext, self: gsap.Context) => void | (() => void),
  deps: DependencyList = [],
) {
  useIsoLayoutEffect(() => {
    registerGsap();
    const el = scope.current;
    if (!el) return;
    const mm = gsap.matchMedia(el);
    mm.add(
      {
        // «all» совпадает всегда — без него колбэк не вызовется, если ни одно условие не истинно
        base: 'all',
        reduced: '(prefers-reduced-motion: reduce)',
        mobile: '(max-width: 760px)',
        hover: '(hover: hover) and (pointer: fine)',
      },
      (context) => {
        const c = context.conditions as unknown as MotionContext;
        return setup({ reduced: !!c.reduced, mobile: !!c.mobile, hover: !!c.hover }, context as unknown as gsap.Context);
      },
    );
    return () => mm.revert();
  }, deps);
}

export { gsap, ScrollTrigger, SplitText };
