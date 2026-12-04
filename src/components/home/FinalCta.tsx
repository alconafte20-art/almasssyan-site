import { site } from '@/content/site';
import { Reveal } from '@/components/motion/Reveal';
import { Phone } from '@/components/ui/Phone';
import { LeadForm } from '@/components/forms/LeadForm';
import styles from './FinalCta.module.css';

/** Заявка — сигнальная красная плоскость: единственный крупный красный блок на сайте */
export function FinalCta({ index = '07', source = 'home' }: { index?: string; source?: string }) {
  const { cta, contacts } = site;
  return (
    <section className={styles.cta} aria-labelledby="cta-title" id="zayavka">
      <div className={`container grid ${styles.grid}`}>
        <div className={styles.side}>
          <p className="mono">
            {index} — {cta.label}
          </p>
          <h2 id="cta-title" className={`display ${styles.title}`}>
            {cta.titleLines.map((line, i) => (
              <Reveal key={line} as="span" variant="lines" delay={i * 0.08} className={styles.line}>
                {line}
              </Reveal>
            ))}
          </h2>
          <p className={styles.text}>{cta.text}</p>

          <div className={styles.direct}>
            <p className="mono">Или напрямую</p>
            <div className={styles.contact}>
              <span className="mono">Менеджер в Хоргосе</span>
              <Phone phone={contacts.manager.phone} whatsapp={contacts.manager.whatsapp} />
            </div>
            <div className={styles.contact}>
              <span className="mono">Алмас · видеосозвон</span>
              <Phone phone={contacts.main.phone} whatsapp={contacts.main.whatsapp} />
            </div>
          </div>
        </div>

        <div className={styles.formWrap}>
          <LeadForm source={source} buttonVariant="ink" />
        </div>
      </div>
    </section>
  );
}
