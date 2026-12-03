'use client';

import { useEffect, useRef, useState } from 'react';
import { site, waLink } from '@/content/site';
import { type Car, carWaText, formatPrice } from '@/lib/cars';
import { Button } from '@/components/ui/Button';
import { useLenis } from '@/components/core/SmoothScroll';
import styles from './BuyPanel.module.css';

/** Кнопки покупки + нижняя липкая панель на смартфоне, которая появляется, когда основные кнопки ушли из вида */
export function BuyPanel({ car }: { car: Car }) {
  const ref = useRef<HTMLDivElement>(null);
  const [dock, setDock] = useState(false);
  const lenis = useLenis();
  const wa = waLink(site.contacts.manager.whatsapp, carWaText(car));

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setDock(!e.isIntersecting && e.boundingClientRect.top < 0), {
      threshold: 0,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const toForm = () => {
    // ищем форму в пределах своей страницы: роутер держит скрытыми несколько прошлых страниц
    const scope = ref.current?.closest('article') ?? document;
    const target = scope.querySelector<HTMLElement>('#car-request');
    if (!target) return;
    if (lenis) lenis.scrollTo(target, { offset: -80 });
    else target.scrollIntoView({ behavior: 'smooth' });
    window.setTimeout(() => target.querySelector<HTMLInputElement>('input[name="name"]')?.focus({ preventScroll: true }), 900);
  };

  return (
    <>
      <div ref={ref} className={styles.actions}>
        <Button href={wa} external variant="signal" size="lg" full magnetic>
          Узнать про эту машину
        </Button>
        <Button variant="line" size="lg" full arrow={false} onClick={toForm}>
          Оставить заявку
        </Button>
        <p className={`mono muted ${styles.hint}`}>Ответим в WhatsApp. Перед оплатой — видеосозвон с Алмасом.</p>
      </div>

      <div className={`${styles.dock} ${dock ? styles.dockOn : ''}`} aria-hidden={!dock} inert={!dock}>
        <div className={styles.dockInfo}>
          <span className="mono muted">{car.title}</span>
          <b className="tnum">{formatPrice(car.price)}</b>
        </div>
        <a className={`mono ${styles.dockBtn}`} href={wa} target="_blank" rel="noopener noreferrer">
          WhatsApp
        </a>
      </div>
    </>
  );
}
