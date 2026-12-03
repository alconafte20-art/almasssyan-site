import type { Metadata } from 'next';
import { TLink } from '@/components/core/Transition';
import { Button } from '@/components/ui/Button';
import styles from './not-found.module.css';

export const metadata: Metadata = {
  title: 'Страница не найдена',
  robots: { index: false },
};

export default function NotFound() {
  return (
    <section className={styles.nf} data-theme="ink">
      <div className={`container ${styles.inner}`}>
        <p className="mono muted">Ошибка 404</p>
        <h1 className={`display ${styles.code}`}>404</h1>
        <p className={`lead ${styles.text}`}>
          Такой страницы нет. Возможно, машину уже продали — объявления в каталоге обновляются.
        </p>
        <div className={styles.actions}>
          <Button href="/catalog" variant="signal" size="lg">
            Смотреть наличие
          </Button>
          <TLink href="/" className={`mono ${styles.home}`}>
            На главную
          </TLink>
        </div>
      </div>
    </section>
  );
}
