import { site } from '@/content/site';
import { Reveal } from '@/components/motion/Reveal';
import styles from './Faq.module.css';

/**
 * Вопросы и ответы. Ответы — только из того, что компания сама публикует.
 * TODO: дополните вопросами, которые чаще всего задают менеджерам (сроки, оплата, гарантия).
 */
const faq = [
  {
    q: 'Как убедиться, что я пишу именно вам, а не мошенникам?',
    a: `Мошенники ставят аватар Алмаса и собирают предоплаты. Правило одно: перед оплатой — личный видеосозвон с Алмасом по единому номеру ${site.contacts.main.phone} (WhatsApp). Без созвона не платите никому.`,
  },
  {
    q: 'Сколько стоит бронь?',
    a: `Бронь — ${site.terms.reservation}. Она закрепляет автомобиль за вами.`,
  },
  {
    q: 'Можно посмотреть машину до покупки?',
    a: 'Да. На видеосозвоне покажем автомобиль вживую на площадке в Хоргосе. В каждой карточке на сайте — реальные фото из объявления.',
  },
  {
    q: 'Что, если на машине есть окрасы?',
    a: 'Мы пишем об этом в объявлении сразу — например, «окрашено правое переднее крыло». Такие пометки есть в карточке автомобиля во вкладке «Состояние».',
  },
  {
    q: 'В какие страны доставляете?',
    a: `Работаем более чем с 20 странами напрямую из Хоргоса: ${site.countries.map((c) => c.name).join(', ')}. Если вашей страны нет в списке — спросите менеджера.`,
  },
  {
    q: 'Сколько стоит доставка и растаможка?',
    a: 'Зависит от страны и автомобиля. Менеджер посчитает до оплаты, чтобы итоговая сумма была понятна заранее.',
  },
  {
    q: 'Нужной машины нет в каталоге. Что делать?',
    a: 'Напишите, что ищете: марку, модель, комплектацию, цвет и бюджет. Подберём из того, что есть на площадке, или привезём под заказ.',
  },
];

export function Faq({ index = '04' }: { index?: string }) {
  return (
    <section className="section" data-theme="paper" aria-labelledby="faq-title">
      <div className={`container grid ${styles.grid}`}>
        <div className={styles.side}>
          <p className="mono">
            <span className="accent">{index}</span> — Вопросы
          </p>
          <Reveal as="h2" variant="lines" className={`display ${styles.title}`} id="faq-title">
            Коротко о главном
          </Reveal>
        </div>
        <div className={styles.list}>
          {faq.map((item, i) => (
            <details key={item.q} className={styles.item} name="faq" open={i === 0}>
              <summary className={styles.q}>
                <span className={`mono ${styles.num}`}>{String(i + 1).padStart(2, '0')}</span>
                <span className={styles.qText}>{item.q}</span>
                <span className={styles.icon} aria-hidden="true" />
              </summary>
              <div className={styles.a}>
                <p>{item.a}</p>
              </div>
            </details>
          ))}
        </div>
      </div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
          }).replace(/</g, '\\u003c'),
        }}
      />
    </section>
  );
}
