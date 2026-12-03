import { site } from '@/content/site';
import { Reveal } from '@/components/motion/Reveal';
import { TLink } from '@/components/core/Transition';
import styles from './Services.module.css';

/** Услуги — «манифест груза»: строки таблицы, которые заливаются при наведении */
export function Services({
  index = '03',
  heading = true,
  theme = 'paper',
}: {
  index?: string;
  heading?: boolean;
  theme?: 'paper' | 'ink';
}) {
  const { services } = site;
  return (
    <section className="section" data-theme={theme} aria-labelledby="services-title">
      <div className="container">
        {heading && (
          <header className={`grid ${styles.head}`}>
            <p className={`mono ${styles.label}`}>
              <span className="accent">{index}</span> — {services.label}
            </p>
            <Reveal as="h2" variant="lines" className={`display t-h2 ${styles.title}`} id="services-title">
              {services.title}
            </Reveal>
          </header>
        )}

        <Reveal as="ol" variant="stagger" className={styles.list}>
          {services.items.map((item, i) => (
            <li key={item.title} className={styles.row}>
              <span className={styles.fill} aria-hidden="true" />
              <span className={`mono ${styles.num}`}>{String(i + 1).padStart(2, '0')}</span>
              <h3 className={`display ${styles.name}`}>{item.title}</h3>
              <div className={styles.desc}>
                <p>{item.text}</p>
                {item.cta && (
                  <TLink href={item.cta.href} className={`mono ${styles.cta}`}>
                    {item.cta.label} →
                  </TLink>
                )}
              </div>
            </li>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
