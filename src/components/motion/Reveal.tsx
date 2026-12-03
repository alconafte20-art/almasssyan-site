'use client';

import { useRef, type CSSProperties, type ElementType, type ReactNode } from 'react';
import { gsap, SplitText, useGsap } from '@/lib/gsap';

type Variant = 'lines' | 'fade' | 'stagger' | 'mask' | 'rule';

type Props = {
  as?: ElementType;
  /**
   * lines   — текст выезжает построчно из-под маски
   * fade    — блок всплывает
   * stagger — прямые потомки всплывают по очереди
   * mask    — блок (картинка) открывается шторкой снизу вверх, содержимое «доезжает»
   * rule    — линия прочерчивается слева направо
   */
  variant?: Variant;
  delay?: number;
  /** точка срабатывания ScrollTrigger */
  start?: string;
  /** анимировать сразу, без привязки к скроллу (для первого экрана внутренних страниц) */
  immediate?: boolean;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
  id?: string;
};

export function Reveal({
  as: Tag = 'div',
  variant = 'fade',
  delay = 0,
  start = 'top 88%',
  immediate = false,
  className,
  style,
  children,
  id,
}: Props) {
  const ref = useRef<HTMLElement>(null);

  useGsap(
    ref,
    ({ reduced, mobile }) => {
      const el = ref.current;
      if (!el || reduced) return;
      const st = immediate ? undefined : { trigger: el, start, once: true };

      if (variant === 'lines') {
        SplitText.create(el, {
          type: 'lines',
          mask: 'lines',
          linesClass: 'split-line',
          autoSplit: true,
          onSplit(self) {
            return gsap.from(self.lines, {
              yPercent: 112,
              duration: 1.25,
              stagger: 0.085,
              delay,
              ease: 'out',
              scrollTrigger: st,
            });
          },
        });
      } else if (variant === 'stagger') {
        gsap.from(el.children, {
          y: 36,
          autoAlpha: 0,
          duration: 1.1,
          stagger: 0.08,
          delay,
          ease: 'out',
          scrollTrigger: st,
        });
      } else if (variant === 'mask' && !mobile) {
        const inner = el.firstElementChild;
        const tl = gsap.timeline({
          delay,
          scrollTrigger: st,
          // после раскрытия снимаем клип и масштаб, чтобы не мешать вёрстке (вылеты за край, sticky)
          onComplete: () => gsap.set([el, inner].filter(Boolean), { clearProps: 'clipPath,transform' }),
        });
        tl.fromTo(
          el,
          { clipPath: 'inset(100% 0% 0% 0%)' },
          { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'inOut' },
          0,
        );
        if (inner) tl.fromTo(inner, { scale: 1.28 }, { scale: 1, duration: 1.8, ease: 'out' }, 0);
      } else if (variant === 'rule') {
        gsap.from(el, { scaleX: 0, transformOrigin: 'left center', duration: 1.4, delay, ease: 'inOut', scrollTrigger: st });
      } else {
        // clearProps: после появления не оставляем transform — иначе он ломает position: fixed/sticky внутри
        gsap.from(el, { y: 32, autoAlpha: 0, duration: 1.15, delay, ease: 'out', scrollTrigger: st, clearProps: 'transform' });
      }
    },
    [variant, delay, start, immediate],
  );

  return (
    <Tag ref={ref} className={className} style={style} id={id}>
      {children}
    </Tag>
  );
}
