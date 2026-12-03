import type { ReactNode } from 'react';
import { Reveal } from '@/components/motion/Reveal';
import styles from './PageHead.module.css';

/** Шапка внутренней страницы: огромный заголовок, номер раздела и короткий текст */
export function PageHead({
  label,
  title,
  aside,
  children,
  theme = 'ink',
}: {
  label: string;
  title: string;
  aside?: ReactNode;
  children?: ReactNode;
  theme?: 'ink' | 'paper';
}) {
  return (
    <header className={styles.head} data-theme={theme}>
      <div className={`container ${styles.inner}`}>
        <p className={`mono ${styles.label}`}>{label}</p>
        <Reveal as="h1" variant="lines" immediate delay={0.15} className={`display ${styles.title}`}>
          {title}
        </Reveal>
        {(children || aside) && (
          <div className={styles.bottom}>
            {children && (
              <Reveal immediate delay={0.45} className={styles.text}>
                {children}
              </Reveal>
            )}
            {aside && (
              <Reveal immediate delay={0.55} className={styles.aside}>
                {aside}
              </Reveal>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
