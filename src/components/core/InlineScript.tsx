'use client';

/** Инлайн-скрипт, который выполняется до первой отрисовки (см. docs: preventing-flash-before-hydration) */
export function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === 'undefined' ? 'text/javascript' : 'text/plain'}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
