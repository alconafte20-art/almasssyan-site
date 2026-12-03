import type { Metadata } from 'next';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { cars, getCar, similarCars, formatPrice, formatMileage, powertrainLabel, formatDate } from '@/lib/cars';
import { site, withBase } from '@/content/site';
import { TLink } from '@/components/core/Transition';
import { Reveal } from '@/components/motion/Reveal';
import { Gallery } from '@/components/car/Gallery';
import { CarSpecs } from '@/components/car/CarSpecs';
import { BuyPanel } from '@/components/car/BuyPanel';
import { CarCard } from '@/components/catalog/CarCard';
import { LeadForm } from '@/components/forms/LeadForm';
import { Stamp } from '@/components/ui/Stamp';
import styles from './car.module.css';

export function generateStaticParams() {
  return cars.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<'/catalog/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const car = getCar(slug);
  if (!car) return { title: 'Автомобиль не найден', robots: { index: false } };
  const facts = [car.year, formatMileage(car), car.powertrain ? powertrainLabel[car.powertrain] : null, formatPrice(car.price)]
    .filter(Boolean)
    .join(' · ');
  const title = `${car.title}${car.year ? ` ${car.year}` : ''} — в наличии в Хоргосе`;
  const description = `${car.title}: ${facts}. Реальные фото, видеосозвон перед оплатой, экспортные документы и доставка из Хоргоса.`;
  return {
    title,
    description,
    alternates: { canonical: withBase(`/catalog/${car.slug}`) },
    openGraph: {
      title,
      description,
      url: withBase(`/catalog/${car.slug}`),
      images: car.photos[0] ? [{ url: withBase(car.photos[0].src), width: car.photos[0].w, height: car.photos[0].h }] : undefined,
    },
  };
}

export default function CarPage({ params }: PageProps<'/catalog/[slug]'>) {
  return (
    <Suspense fallback={<div className={styles.skeleton} aria-hidden="true" />}>
      <CarContent params={params} />
    </Suspense>
  );
}

async function CarContent({ params }: Pick<PageProps<'/catalog/[slug]'>, 'params'>) {
  const { slug } = await params;
  const car = getCar(slug);
  if (!car) notFound();

  const similar = similarCars(car, 3);
  const keyFacts = [
    car.year ? { k: 'Год', v: String(car.year) } : null,
    { k: 'Пробег', v: formatMileage(car) },
    car.powertrain ? { k: 'Тип', v: powertrainLabel[car.powertrain] } : null,
    car.colorExterior ? { k: 'Цвет', v: car.colorExterior } : null,
  ].filter(Boolean) as { k: string; v: string }[];
  const inStock = car.status.some((s) => /наличии/i.test(s));

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Car',
    name: car.title,
    brand: { '@type': 'Brand', name: car.brand },
    model: car.model,
    vehicleModelDate: car.year ? String(car.year) : undefined,
    color: car.colorExterior ?? undefined,
    itemCondition: car.condition === 'new' ? 'https://schema.org/NewCondition' : 'https://schema.org/UsedCondition',
    mileageFromOdometer: car.mileageKm ? { '@type': 'QuantitativeValue', value: car.mileageKm, unitCode: 'KMT' } : undefined,
    image: car.photos.slice(0, 4).map((p) => `${site.url}${p.src}`),
    offers: car.price
      ? {
          '@type': 'Offer',
          price: car.price.amount,
          priceCurrency: car.price.currency,
          availability: 'https://schema.org/InStock',
          seller: { '@type': 'AutoDealer', name: site.name },
        }
      : undefined,
  };

  return (
    <article className={styles.page} data-theme="paper">
      <div className={`container ${styles.top}`}>
        <nav className={`mono ${styles.crumbs}`} aria-label="Хлебные крошки">
          <TLink href="/catalog">Наличие</TLink>
          <span aria-hidden="true">/</span>
          <TLink href={`/catalog?brand=${encodeURIComponent(car.brand)}`}>{car.brand}</TLink>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{car.model || car.title}</span>
        </nav>

        <div className={styles.hero}>
          <div className={styles.media}>
            <Reveal variant="mask" immediate delay={0.1} className={styles.mediaReveal}>
              <div>
                <Gallery photos={car.photos} title={car.title} />
              </div>
            </Reveal>
          </div>

          <aside className={styles.panel}>
            <div className={styles.panelSticky}>
              <p className={`mono ${styles.brand}`}>
                <span>{car.brand}</span>
                <span className="muted">№ {car.id}</span>
              </p>
              <Reveal as="h1" variant="lines" immediate delay={0.25} className={`display ${styles.title}`}>
                {car.model || car.title}
              </Reveal>

              <p className={`${styles.price} tnum`}>{formatPrice(car.price)}</p>

              <dl className={styles.facts}>
                {keyFacts.map((f) => (
                  <div key={f.k}>
                    <dt className="mono muted">{f.k}</dt>
                    <dd>{f.v}</dd>
                  </div>
                ))}
              </dl>

              <BuyPanel car={car} />

              <p className={`mono muted ${styles.source}`}>
                Объявление в{' '}
                <a href={car.source} target="_blank" rel="noopener noreferrer">
                  Telegram-канале
                </a>
                {car.postedAt && <> · {formatDate(car.postedAt)}</>}
              </p>

              {inStock && <Stamp top="现车" bottom="В наличии" className={styles.stamp} />}
            </div>
          </aside>
        </div>
      </div>

      <section className={`container ${styles.specs}`} aria-label="Характеристики">
        <div className={styles.specsGrid}>
          <div className={styles.specsIntro}>
            <p className="mono">
              <span className="accent">01</span> — Характеристики
            </p>
            <Reveal as="h2" variant="lines" className={`display ${styles.h2}`}>
              Всё, что известно о машине
            </Reveal>
            <p className="muted">
              Данные из объявления компании. Чего здесь нет — уточним у площадки и покажем на видеосозвоне.
            </p>
          </div>
          <Reveal className={styles.specsDoc}>
            <CarSpecs car={car} />
          </Reveal>
        </div>
      </section>

      <section className={styles.request} id="car-request" data-theme="ink" aria-labelledby="request-title">
        <div className={`container ${styles.requestGrid}`}>
          <div>
            <p className="mono">
              <span className="accent">02</span> — Заявка
            </p>
            <h2 id="request-title" className={`display ${styles.h2}`}>
              Хочу эту машину
            </h2>
            <p className="muted">
              Ответим в WhatsApp: актуальна ли цена, сколько займёт доставка в вашу страну и когда удобно созвониться по
              видео.
            </p>
          </div>
          <LeadForm
            source={`car:${car.id}`}
            interest={`${car.title}${car.year ? `, ${car.year}` : ''} (№ ${car.id})`}
            submitLabel="Узнать про машину"
          />
        </div>
      </section>

      {similar.length > 0 && (
        <section className={`container ${styles.similar}`} aria-labelledby="similar-title">
          <div className={styles.similarHead}>
            <h2 id="similar-title" className={`display ${styles.h2}`}>
              Похожие в наличии
            </h2>
            <TLink href="/catalog" className={`mono ${styles.all}`}>
              Весь каталог →
            </TLink>
          </div>
          <div className={styles.similarGrid}>
            {similar.map((c) => (
              <CarCard key={c.id} car={c} />
            ))}
          </div>
        </section>
      )}

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
    </article>
  );
}
