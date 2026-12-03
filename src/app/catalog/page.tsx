import type { Metadata } from 'next';
import { withBase } from '@/content/site';
import { Suspense } from 'react';
import { cars, brandsWithCount } from '@/lib/cars';
import { PageHead } from '@/components/core/PageHead';
import { Catalog, CatalogFallback } from '@/components/catalog/Catalog';
import { FinalCta } from '@/components/home/FinalCta';

export const metadata: Metadata = {
  title: 'Авто в наличии в Хоргосе',
  description: `Каталог: ${cars.length} автомобилей и электромобилей из Китая в наличии в Хоргосе — Zeekr, Xiaomi, Li Auto, BMW, Audi, Toyota, Geely и другие. Реальные фото, год, пробег и цена.`,
  alternates: { canonical: withBase('/catalog') },
};

export default function CatalogPage() {
  const brands = brandsWithCount();
  return (
    <>
      <PageHead
        label={`Хоргос · ${cars.length} авто · ${brands.length} марок`}
        title="Наличие"
        aside={
          <p className="mono muted">
            Фото — из объявлений компании
            <br />
            Цены — на дату публикации
          </p>
        }
      >
        Машины, которые стоят на площадке в Хоргосе. Ищите по марке и модели, фильтруйте по типу, пробегу и бюджету.
      </PageHead>

      <section className="section" style={{ paddingTop: 0 }} aria-label="Каталог автомобилей">
        <div className="container">
          <Suspense fallback={<CatalogFallback cars={cars} />}>
            <Catalog cars={cars} brands={brands} />
          </Suspense>
        </div>
      </section>

      <FinalCta index="—" source="catalog" />
    </>
  );
}
