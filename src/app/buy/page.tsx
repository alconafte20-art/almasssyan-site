import type { Metadata } from 'next';
import { site, withBase } from '@/content/site';
import { radarPoints, radarRings, radarSweepPath } from '@/lib/radar';
import { PageHead } from '@/components/core/PageHead';
import { Process } from '@/components/home/Process';
import { Services } from '@/components/home/Services';
import { Radar } from '@/components/home/Radar';
import { FinalCta } from '@/components/home/FinalCta';
import { Faq } from '@/components/buy/Faq';

export const metadata: Metadata = {
  title: 'Как купить авто из Китая',
  description:
    'Как проходит покупка автомобиля из Хоргоса: выбор, обязательный видеосозвон перед оплатой, бронь 1000 $, экспортные документы, доставка и таможня в 20+ стран.',
  alternates: { canonical: withBase('/buy') },
};

export default function BuyPage() {
  return (
    <>
      <PageHead
        label="Покупка · шаг за шагом"
        title="Как купить"
        aside={
          <p className="mono muted">
            Бронь — {site.terms.reservation}
            <br />
            Перед оплатой — видеосозвон
          </p>
        }
      >
        От выбора машины до ключей в вашей стране. Главное правило — платите только после личного видеосозвона с Алмасом.
      </PageHead>
      <Process index="01" />
      <Services index="02" theme="ink" />
      <Faq index="03" />
      <Radar index="04" points={radarPoints()} rings={radarRings()} sweepPath={radarSweepPath()} />
      <FinalCta index="05" source="buy" />
    </>
  );
}
