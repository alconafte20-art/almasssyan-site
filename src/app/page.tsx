import { cars, brandsWithCount, featuredCars } from '@/lib/cars';
import { radarPoints, radarRings, radarSweepPath } from '@/lib/radar';
import { Hero } from '@/components/home/Hero';
import { Manifest } from '@/components/home/Manifest';
import { StockRail } from '@/components/home/StockRail';
import { Services } from '@/components/home/Services';
import { Radar } from '@/components/home/Radar';
import { Process } from '@/components/home/Process';
import { Trust } from '@/components/home/Trust';
import { FinalCta } from '@/components/home/FinalCta';

export default function HomePage() {
  const stats = [
    { value: cars.length, label: 'авто в наличии сейчас' },
    { value: brandsWithCount().length, label: 'марок на площадке' },
    { value: 20, suffix: '+', label: 'стран доставки' },
  ];

  return (
    <>
      <Hero stock={cars.length} />
      <Manifest stats={stats} />
      <StockRail cars={featuredCars(8)} total={cars.length} />
      <Services />
      <Radar points={radarPoints()} rings={radarRings()} sweepPath={radarSweepPath()} />
      <Process />
      <Trust />
      <FinalCta />
    </>
  );
}
