import { waLink, defaultWaText } from '@/content/site';
import styles from './Phone.module.css';

/**
 * Номер телефона, на который можно нажать:
 * сам номер — звонок (tel:), рядом — кнопка WhatsApp с готовым текстом.
 */
export function Phone({
  phone,
  whatsapp,
  waText = defaultWaText,
  size = 'md',
  className,
}: {
  phone: string;
  /** номер только цифрами, без «+», например 77778555333 */
  whatsapp: string;
  waText?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  return (
    <span className={`${styles.phone} ${styles[size]} ${className ?? ''}`}>
      <a className={styles.num} href={`tel:+${whatsapp}`} aria-label={`Позвонить: ${phone}`}>
        {phone}
      </a>
      <a
        className={`mono ${styles.wa}`}
        href={waLink(whatsapp, waText)}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Написать в WhatsApp: ${phone}`}
      >
        WhatsApp
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" aria-hidden="true">
          <path d="M7 17 17 7M9 7h8v8" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      </a>
    </span>
  );
}
