import styles from './Stamp.module.css';

/**
 * Печать — фирменный знак сайта: красный штамп, как на экспортных документах.
 * top — иероглифы (现车 «машина в наличии», 视频 «видео»), bottom — подпись по-русски.
 */
export function Stamp({
  top,
  bottom,
  className,
  size = 'md',
}: {
  top: string;
  bottom: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  return (
    <span className={`${styles.stamp} ${styles[size]} ${className ?? ''}`} aria-label={bottom} role="img">
      <span className={styles.zh} aria-hidden="true">
        {top}
      </span>
      <span className={`${styles.ru} mono`} aria-hidden="true">
        {bottom}
      </span>
    </span>
  );
}
