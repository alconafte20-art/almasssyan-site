import type { Metadata } from 'next';
import { withBase } from '@/content/site';
import { site, waLink, defaultWaText } from '@/content/site';
import { PageHead } from '@/components/core/PageHead';
import { Reveal } from '@/components/motion/Reveal';
import { LeadForm } from '@/components/forms/LeadForm';
import { Stamp } from '@/components/ui/Stamp';
import styles from './contacts.module.css';

export const metadata: Metadata = {
  title: 'Контакты',
  description: `WhatsApp ${site.contacts.manager.phone} (менеджер в Хоргосе) и ${site.contacts.main.phone} (Алмас, видеосозвон перед оплатой). Telegram, Instagram, YouTube.`,
  alternates: { canonical: withBase('/contacts') },
};

export default function ContactsPage() {
  const { contacts, socials, place, trust } = site;
  const phones = [
    { ...contacts.manager, note: 'Наличие, цены, расчёт доставки' },
    { ...contacts.main, note: 'Единый номер для видеосозвона перед оплатой' },
  ];

  return (
    <>
      <PageHead label={`${place.city} · ${place.country} · ${place.coordsLabel}`} title="Контакты">
        Быстрее всего — WhatsApp. Пишите в любое время, ответим, как только сможем.
        {/* TODO: если есть часы работы менеджеров — укажите их в site.place.hours */}
        {place.hours && <> Часы работы: {place.hours}.</>}
      </PageHead>

      <section className={`section ${styles.phones}`} data-theme="ink" aria-label="Телефоны и мессенджеры">
        <div className="container">
          <ul className={styles.phoneList}>
            {phones.map((p) => (
              <li key={p.whatsapp}>
                <a className={styles.phone} href={waLink(p.whatsapp, defaultWaText)} target="_blank" rel="noopener noreferrer">
                  <span className={`mono ${styles.phoneLabel}`}>{p.label}</span>
                  <span className={`display ${styles.phoneNum}`}>{p.phone}</span>
                  <span className={`muted ${styles.phoneNote}`}>{p.note}</span>
                  <span className={`mono ${styles.phoneGo}`}>Написать →</span>
                </a>
              </li>
            ))}
          </ul>

          <div className={styles.channels}>
            <div className={styles.block}>
              <p className="mono muted">Telegram · менеджеры</p>
              {contacts.telegramManagers.map((m) => (
                <a key={m.handle} href={`https://t.me/${m.handle}`} target="_blank" rel="noopener noreferrer">
                  @{m.handle}
                </a>
              ))}
            </div>
            <div className={styles.block}>
              <p className="mono muted">Каналы</p>
              <a href={socials.telegram.url} target="_blank" rel="noopener noreferrer">
                Telegram · {socials.telegram.stat} подписчиков
              </a>
              <a href={socials.instagram.url} target="_blank" rel="noopener noreferrer">
                Instagram · {socials.instagram.stat} подписчиков
              </a>
              <a href={socials.youtube.url} target="_blank" rel="noopener noreferrer">
                YouTube · {socials.youtube.handle}
              </a>
            </div>
            <div className={styles.block}>
              <p className="mono muted">Где мы</p>
              {/* TODO: точный адрес площадки — site.place.address */}
              <p>{place.address ?? `${place.city} (${place.cityZh}), ${place.country}`}</p>
              <p className="mono muted">{place.coordsLabel}</p>
              {contacts.email && <a href={`mailto:${contacts.email}`}>{contacts.email}</a>}
            </div>
          </div>

          <Reveal className={styles.warning}>
            <Stamp top="注意" bottom="Внимание" />
            <div>
              <h2 className={`display ${styles.warningTitle}`}>{trust.rule.title}</h2>
              <p>{trust.rule.text}</p>
            </div>
          </Reveal>
        </div>
      </section>

      <section className={`section ${styles.formSection}`} data-theme="paper" aria-labelledby="contact-form-title">
        <div className={`container ${styles.formGrid}`}>
          <div className={styles.formIntro}>
            <p className="mono">
              <span className="accent">—</span> Заявка
            </p>
            <h2 id="contact-form-title" className={`display ${styles.formTitle}`}>
              Расскажите, какую машину ищете
            </h2>
            <p className="muted">Ответим в WhatsApp по номеру из заявки.</p>
          </div>
          <LeadForm source="contacts" />
        </div>
      </section>
    </>
  );
}
