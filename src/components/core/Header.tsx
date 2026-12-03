'use client';

import { useEffect, useRef, useState } from 'react';
import { site, waLink, defaultWaText } from '@/content/site';
import { gsap, useGsap } from '@/lib/gsap';
import { TLink } from './Transition';
import { useLenis } from './SmoothScroll';
import styles from './Header.module.css';

export function Header({ stock }: { stock: number }) {
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const lenis = useLenis();
  const tl = useRef<gsap.core.Timeline | null>(null);

  // шапка уезжает при прокрутке вниз и возвращается при прокрутке вверх
  useEffect(() => {
    let last = window.scrollY;
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        if (Math.abs(y - last) > 6) {
          setHidden(y > last && y > 160);
          last = y;
        }
        ticking = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.header = hidden && !open ? 'hidden' : 'shown';
  }, [hidden, open]);

  useGsap(menuRef, ({ reduced }) => {
    const el = menuRef.current;
    if (!el) return;
    const items = el.querySelectorAll('[data-menu-item]');
    const meta = el.querySelectorAll('[data-menu-meta]');
    gsap.set(el, { clipPath: 'inset(0% 0% 100% 0%)', visibility: 'hidden' });
    tl.current = gsap
      .timeline({ paused: true })
      .set(el, { visibility: 'visible' })
      .to(el, { clipPath: 'inset(0% 0% 0% 0%)', duration: reduced ? 0.01 : 0.8, ease: 'inOut' })
      .from(items, { yPercent: 110, duration: reduced ? 0.01 : 0.9, stagger: 0.07, ease: 'out' }, reduced ? 0 : '-=0.35')
      .from(meta, { autoAlpha: 0, y: 16, duration: reduced ? 0.01 : 0.7, stagger: 0.05 }, reduced ? 0 : '-=0.6');
    return () => {
      tl.current = null;
    };
  });

  useEffect(() => {
    const t = tl.current;
    if (!t) return;
    if (open) {
      lenis?.stop();
      document.documentElement.classList.add('menu-open');
      t.timeScale(1).play();
    } else {
      lenis?.start();
      document.documentElement.classList.remove('menu-open');
      t.timeScale(1.6).reverse();
    }
  }, [open, lenis]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const close = () => setOpen(false);

  return (
    <>
      <header className={`${styles.header} ${hidden && !open ? styles.hidden : ''}`}>
        <div className={styles.bar}>
          <TLink href="/" className={styles.logo} aria-label="Almasssyan — на главную" onClick={close}>
            <span className={`${styles.word} display`}>Almasssyan</span>
            <span className={`${styles.zh} mono`} aria-hidden="true">
              {site.place.cityZh}
            </span>
          </TLink>

          <nav className={styles.nav} aria-label="Основная навигация">
            {site.nav.map((item) => (
              <TLink key={item.href} href={item.href} className={`${styles.link} mono`}>
                <span>{item.label}</span>
                {item.href === '/catalog' && (
                  <sup className={styles.count} aria-label={`, ${stock} авто`}>
                    {stock}
                  </sup>
                )}
              </TLink>
            ))}
          </nav>

          <a
            className={`${styles.wa} mono`}
            href={waLink(site.contacts.manager.whatsapp, defaultWaText)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <span className={styles.dot} aria-hidden="true" />
            WhatsApp
          </a>

          <button
            type="button"
            className={`${styles.burger} mono`}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((v) => !v)}
          >
            <span className={styles.burgerText}>{open ? 'Закрыть' : 'Меню'}</span>
            <span className={`${styles.burgerIcon} ${open ? styles.burgerOpen : ''}`} aria-hidden="true" />
          </button>
        </div>
      </header>

      <div ref={menuRef} id="mobile-menu" className={styles.menu} aria-hidden={!open} inert={!open}>
        <nav className={styles.menuNav} aria-label="Меню">
          {[{ href: '/', label: 'Главная' }, ...site.nav].map((item, i) => (
            <TLink key={item.href} href={item.href} className={styles.menuLink} onClick={close}>
              <span className="line-mask">
                <span data-menu-item className="display">
                  {item.label}
                  {item.href === '/catalog' && <sup className={styles.menuCount}>{stock}</sup>}
                </span>
              </span>
              <span className={`${styles.menuIndex} mono`} data-menu-meta>
                0{i + 1}
              </span>
            </TLink>
          ))}
        </nav>
        <div className={styles.menuFoot}>
          <a
            data-menu-meta
            className={styles.menuContact}
            href={waLink(site.contacts.manager.whatsapp, defaultWaText)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <span className="mono muted">WhatsApp · менеджер</span>
            <span className={styles.menuPhone}>{site.contacts.manager.phone}</span>
          </a>
          <a
            data-menu-meta
            className={styles.menuContact}
            href={waLink(site.contacts.main.whatsapp, defaultWaText)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <span className="mono muted">WhatsApp · Алмас</span>
            <span className={styles.menuPhone}>{site.contacts.main.phone}</span>
          </a>
          <div data-menu-meta className={`${styles.menuSocials} mono`}>
            <a href={site.socials.telegram.url} target="_blank" rel="noopener noreferrer">
              Telegram
            </a>
            <a href={site.socials.instagram.url} target="_blank" rel="noopener noreferrer">
              Instagram
            </a>
            <a href={site.socials.youtube.url} target="_blank" rel="noopener noreferrer">
              YouTube
            </a>
          </div>
        </div>
      </div>
    </>
  );
}
