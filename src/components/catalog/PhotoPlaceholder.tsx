import styles from './PhotoPlaceholder.module.css';

/**
 * ЗАГЛУШКА ФОТО. Показывается, когда у объявления нет снимков
 * (например, в канале было только видео). Чтобы заменить — добавьте фото
 * в public/cars/<id>/ и пропишите их в src/content/cars.json (поле photos).
 */
export function PhotoPlaceholder({ title }: { title: string }) {
  return (
    <div className={styles.ph} role="img" aria-label={`Фото ${title} пока нет — пришлём по запросу`}>
      <svg viewBox="0 0 1000 720" className={styles.car} aria-hidden="true">
        <path
          d="M118 440Q116 398 140 380L192 352 258 112Q266 86 294 84 500 70 706 84 734 86 742 112L808 352 860 380Q884 398 882 440L872 596Q866 630 832 630H168Q134 630 128 596Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeDasharray="10 12"
        />
        <path d="M152 430H848" stroke="currentColor" strokeWidth="5" />
      </svg>
      <span className={`${styles.label} mono`}>Фото по запросу</span>
    </div>
  );
}
