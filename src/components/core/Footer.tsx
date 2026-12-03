import { site, waLink, defaultWaText } from '@/content/site';
import { TLink } from './Transition';
import styles from './Footer.module.css';

export function Footer() {
  const { contacts, socials, place } = site;
  return (
    <footer className={styles.footer} data-theme="ink">
      <div className={`container ${styles.top}`}>
        <div className={styles.col}>
          <p className="mono muted">Навигация</p>
          <ul className={styles.list}>
            <li>
              <TLink href="/">Главная</TLink>
            </li>
            {site.nav.map((n) => (
              <li key={n.href}>
                <TLink href={n.href}>{n.label}</TLink>
              </li>
            ))}
          </ul>
        </div>

        <div className={styles.col}>
          <p className="mono muted">WhatsApp</p>
          <ul className={styles.list}>
            <li>
              <a href={waLink(contacts.manager.whatsapp, defaultWaText)} target="_blank" rel="noopener noreferrer">
                {contacts.manager.phone}
                <span className={styles.hint}>менеджер в Хоргосе</span>
              </a>
            </li>
            <li>
              <a href={waLink(contacts.main.whatsapp, defaultWaText)} target="_blank" rel="noopener noreferrer">
                {contacts.main.phone}
                <span className={styles.hint}>Алмас · видеосозвон</span>
              </a>
            </li>
          </ul>
        </div>

        <div className={styles.col}>
          <p className="mono muted">Telegram</p>
          <ul className={styles.list}>
            {contacts.telegramManagers.map((m) => (
              <li key={m.handle}>
                <a href={`https://t.me/${m.handle}`} target="_blank" rel="noopener noreferrer">
                  @{m.handle}
                  <span className={styles.hint}>{m.label.toLowerCase()}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className={styles.col}>
          <p className="mono muted">Каналы</p>
          <ul className={styles.list}>
            <li>
              <a href={socials.telegram.url} target="_blank" rel="noopener noreferrer">
                Telegram-канал
              </a>
            </li>
            <li>
              <a href={socials.instagram.url} target="_blank" rel="noopener noreferrer">
                Instagram
              </a>
            </li>
            <li>
              <a href={socials.youtube.url} target="_blank" rel="noopener noreferrer">
                YouTube
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className={styles.wordWrap} aria-hidden="true">
        <span className={`${styles.wordmark} display`}>Almasssyan</span>
      </div>

      <div className={`container ${styles.bottom}`}>
        <p className="mono muted">
          © 2026 Almasssyan · {place.city}, {place.country} · {place.coordsLabel}
        </p>
        <p className={`${styles.note} muted`}>{site.legal.priceNote}</p>
        <TLink href="/privacy" className={`mono ${styles.privacy}`}>
          Политика конфиденциальности
        </TLink>
      </div>
    </footer>
  );
}
