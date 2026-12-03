import { site, waLink } from '@/content/site';
import { getCarById } from '@/lib/cars';
import { Reveal } from '@/components/motion/Reveal';
import { TLink } from '@/components/core/Transition';
import { Stamp } from '@/components/ui/Stamp';
import styles from './Trust.module.css';

/** Доверие — только проверяемые факты: открытые каналы, правило оплаты, честные карточки */
export function Trust({ index = '06' }: { index?: string }) {
  const { trust, socials, founder, contacts } = site;
  const example = getCarById(trust.honesty.exampleCarId);
  const channels = [socials.instagram, socials.telegram, socials.youtube];

  return (
    <section className="section" data-theme="ink" aria-labelledby="trust-title">
      <div className="container">
        <header className={`grid ${styles.head}`}>
          <p className={`mono ${styles.label}`}>
            <span className="accent">{index}</span> — {trust.label}
          </p>
          <div className={styles.headMain}>
            <Reveal as="h2" variant="lines" className="display t-h2" id="trust-title">
              {trust.title}
            </Reveal>
            <Reveal as="p" className={`lead muted ${styles.intro}`} delay={0.15}>
              {trust.text}
            </Reveal>
          </div>
        </header>

        {/* Открытые каналы с реальными цифрами */}
        <Reveal as="ul" variant="stagger" className={styles.channels}>
          {channels.map((c) => (
            <li key={c.label}>
              <a href={c.url} target="_blank" rel="noopener noreferrer" className={styles.channel}>
                <span className={`mono ${styles.chLabel}`}>{c.label}</span>
                <span className={`display ${styles.chStat}`}>{c.stat ?? c.handle}</span>
                <span className={`${styles.chNote} muted`}>
                  {c.stat ? `${c.handle} · ${c.statLabel}` : c.statLabel}
                </span>
                <span className={styles.chArrow} aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="28" height="28" fill="none">
                    <path d="M6 18 18 6M8 6h10v10" stroke="currentColor" strokeWidth="1.5" />
                  </svg>
                </span>
              </a>
            </li>
          ))}
        </Reveal>
        <p className={`mono muted ${styles.asOf}`}>Данные на {socials.statsAsOf}</p>

        <div className={`grid ${styles.cards}`}>
          {/* Правило оплаты */}
          <Reveal as="article" className={`${styles.card} ${styles.rule}`}>
            <Stamp top="视频" bottom="Видеосозвон" className={styles.stamp} />
            <p className="mono accent">Правило № 1</p>
            <h3 className={`display ${styles.cardTitle}`}>{trust.rule.title}</h3>
            <p className={styles.cardText}>{trust.rule.text}</p>
            <a
              className={`mono ${styles.cardLink}`}
              href={waLink(contacts.main.whatsapp, 'Здравствуйте! Хочу созвониться по видео перед покупкой автомобиля.')}
              target="_blank"
              rel="noopener noreferrer"
            >
              Единый номер: {contacts.main.phone} →
            </a>
          </Reveal>

          {/* Честные карточки */}
          <Reveal as="article" className={styles.card} delay={0.1}>
            <p className="mono accent">Правило № 2</p>
            <h3 className={`display ${styles.cardTitle}`}>{trust.honesty.title}</h3>
            <p className={styles.cardText}>{trust.honesty.text}</p>
            {example && (
              <TLink href={`/catalog/${example.slug}`} className={styles.excerpt}>
                <span className="mono muted">
                  Из объявления · {example.title}, {example.year}
                </span>
                <span className={styles.excerptText}>«{trust.honesty.example}»</span>
                <span className={`mono ${styles.cardLink}`}>Открыть карточку →</span>
              </TLink>
            )}
          </Reveal>

          {/* Отзывы и основатель */}
          <Reveal as="article" className={`${styles.card} ${styles.founder}`} delay={0.2}>
            <p className="mono accent">{founder.role}</p>
            <blockquote className={`display ${styles.quote}`}>«{founder.motto}»</blockquote>
            <p className={styles.cardText}>
              {founder.name}. {trust.reviews.text}
            </p>
            <a className={`mono ${styles.cardLink}`} href={socials.reviewsUrl} target="_blank" rel="noopener noreferrer">
              Отзывы в Instagram →
            </a>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
