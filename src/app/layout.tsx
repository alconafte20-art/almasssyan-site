import type { Metadata, Viewport } from 'next';
import { Sofia_Sans_Extra_Condensed, Golos_Text, JetBrains_Mono } from 'next/font/google';
import { site, withBase } from '@/content/site';
import { cars } from '@/lib/cars';
import { InlineScript } from '@/components/core/InlineScript';
import { SmoothScroll } from '@/components/core/SmoothScroll';
import { TransitionProvider } from '@/components/core/Transition';
import { Header } from '@/components/core/Header';
import { Footer } from '@/components/core/Footer';
import './globals.css';

const sofia = Sofia_Sans_Extra_Condensed({
  subsets: ['latin', 'cyrillic'],
  variable: '--font-sofia',
  display: 'swap',
});
const golos = Golos_Text({
  subsets: ['latin', 'cyrillic'],
  variable: '--font-golos',
  display: 'swap',
});
const jet = JetBrains_Mono({
  subsets: ['latin', 'cyrillic'],
  variable: '--font-jet',
  display: 'swap',
});

export const metadata: Metadata = {
  // только домен: пути ниже уже содержат basePath (иначе на GitHub Pages он удвоится в адресе превью)
  metadataBase: new URL(new URL(site.url).origin),
  title: { default: site.title, template: `%s — ${site.name}` },
  description: site.description,
  applicationName: site.name,
  keywords: [
    'авто из Китая',
    'Хоргос',
    'купить авто в Китае',
    'электромобили из Китая',
    'Zeekr',
    'Xiaomi YU7',
    'Li Auto',
    'доставка авто из Китая',
    'Almasssyan',
  ],
  alternates: { canonical: withBase('/') },
  openGraph: {
    type: 'website',
    siteName: site.name,
    title: site.title,
    description: site.description,
    locale: site.locale,
    url: withBase('/'),
  },
  twitter: { card: 'summary_large_image', title: site.title, description: site.description },
  formatDetection: { telephone: false },
  // временная копия на GitHub Pages не должна попадать в поиск
  ...(process.env.NEXT_PUBLIC_STATIC_EXPORT === '1' ? { robots: { index: false, follow: false } } : {}),
};

export const viewport: Viewport = {
  themeColor: '#0a0a0b',
  colorScheme: 'dark',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'AutoDealer',
    name: site.name,
    description: site.description,
    url: site.url,
    founder: { '@type': 'Person', name: site.founder.name },
    address: { '@type': 'PostalAddress', addressLocality: 'Khorgos', addressRegion: 'Xinjiang', addressCountry: 'CN' },
    geo: { '@type': 'GeoCoordinates', latitude: site.place.coords.lat, longitude: site.place.coords.lon },
    telephone: site.contacts.main.phone,
    sameAs: [site.socials.instagram.url, site.socials.telegram.url, site.socials.youtube.url],
  };

  return (
    <html lang="ru" className={`${sofia.variable} ${golos.variable} ${jet.variable}`} suppressHydrationWarning>
      <body>
        <InlineScript html="document.documentElement.classList.add('js')" />
        <a href="#main" className="skip-link mono">
          К содержанию
        </a>
        <SmoothScroll>
          <TransitionProvider>
            <Header stock={cars.length} />
            <main id="main">{children}</main>
            <Footer />
          </TransitionProvider>
        </SmoothScroll>
        <div className="grain" aria-hidden="true" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      </body>
    </html>
  );
}
