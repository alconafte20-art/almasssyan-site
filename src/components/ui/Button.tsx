import type { ReactNode } from 'react';
import { TLink } from '@/components/core/Transition';
import { Magnetic } from '@/components/motion/Magnetic';
import styles from './Button.module.css';

type Props = {
  href?: string;
  /** внешняя ссылка (WhatsApp, Telegram) — откроется в новой вкладке */
  external?: boolean;
  variant?: 'signal' | 'light' | 'ink' | 'line';
  size?: 'md' | 'lg';
  magnetic?: boolean;
  arrow?: boolean;
  type?: 'button' | 'submit';
  onClick?: () => void;
  disabled?: boolean;
  full?: boolean;
  children: ReactNode;
  ariaLabel?: string;
};

export function Button({
  href,
  external,
  variant = 'signal',
  size = 'md',
  magnetic = false,
  arrow = true,
  type = 'button',
  onClick,
  disabled,
  full,
  children,
  ariaLabel,
}: Props) {
  const cls = [styles.btn, styles[variant], styles[size], full ? styles.full : ''].join(' ');
  const inner = (
    <>
      <span className={styles.fill} aria-hidden="true" />
      <span className={styles.label}>
        <span className={styles.text}>{children}</span>
        {arrow && (
          <span className={styles.arrow} aria-hidden="true">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none">
              <path d="M4 12h15M13 5.5 19.5 12 13 18.5" stroke="currentColor" strokeWidth="1.6" />
            </svg>
          </span>
        )}
      </span>
    </>
  );

  let node: ReactNode;
  if (href && external) {
    node = (
      <a className={cls} href={href} target="_blank" rel="noopener noreferrer" aria-label={ariaLabel}>
        {inner}
      </a>
    );
  } else if (href) {
    node = (
      <TLink className={cls} href={href} aria-label={ariaLabel}>
        {inner}
      </TLink>
    );
  } else {
    node = (
      <button className={cls} type={type} onClick={onClick} disabled={disabled} aria-label={ariaLabel}>
        {inner}
      </button>
    );
  }

  return magnetic ? <Magnetic className={full ? styles.fullWrap : undefined}>{node}</Magnetic> : node;
}
