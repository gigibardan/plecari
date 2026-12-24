// src/app/[locale]/despre/page.tsx
// Pagina Despre are rută proprie, în rădăcina locale-ului, NU sub /legal/.
// Motiv: /legal/ e locul unde crawlerele se așteaptă la boilerplate juridic
// (termeni, cookies, confidențialitate). Pagina de autor e un semnal E-E-A-T
// și stă mai bine la /ro/despre. Vechiul URL /{locale}/legal/despre face 301
// către ruta asta (vezi next.config.ts).
//
// Segmentul static `despre` are prioritate față de `[vertical]` în App Router,
// la fel ca `search` și `legal`, deci nu există conflict de rutare.
import { use } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { pages } from '@/lib/content-pages';
import { getAlternates } from '@/lib/metadata';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { wrapTables } from '@/lib/html';
import { wrapImages } from '@/lib/images';
import { formatLongDate } from '@/lib/date';

const SLUG = 'despre';

type Props = { params: Promise<{ locale: string }> };

// Doar localele care au efectiv fișierul content/pages/despre.<locale>.mdx.
export function generateStaticParams() {
  return pages.filter((p) => p.slug === SLUG).map((p) => ({ locale: p.locale }));
}

function findPage(locale: string) {
  return pages.find((p) => p.locale === locale && p.slug === SLUG);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const p = findPage(locale);
  if (!p) return {};
  return {
    title: p.title,
    description: p.description,
    alternates: getAlternates(locale, `/${SLUG}`)
  };
}

export default function AboutPage({ params }: Props) {
  const { locale } = use(params);
  setRequestLocale(locale);

  const p = findPage(locale);
  if (!p) notFound();

  const l = locale === 'en' ? 'en' : 'ro';

  return (
    <main className="legal" style={{ maxWidth: 760, margin: '0 auto' }}>
      <Breadcrumbs
        locale={locale}
        items={[
          { name: l === 'en' ? 'Home' : 'Acasă', path: '/' },
          { name: l === 'en' ? 'About' : 'Despre', path: `/${SLUG}` }
        ]}
      />
      <h1>{p.title}</h1>
      {p.updated && (
        <p style={{ color: '#6f6154', fontSize: '.9rem' }}>
          {l === 'en' ? 'Last updated' : 'Ultima actualizare'}:{' '}
          {formatLongDate(p.updated, l) ?? p.updated}
        </p>
      )}
      {/* HTML compilat la build din markdown — fără new Function */}
      <div dangerouslySetInnerHTML={{ __html: wrapImages(wrapTables(p.body)) }} />
    </main>
  );
}
