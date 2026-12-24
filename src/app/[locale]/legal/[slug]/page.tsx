// src/app/[locale]/legal/[slug]/page.tsx
import {use} from 'react';
import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {setRequestLocale} from 'next-intl/server';
import {pages} from '@/lib/content-pages';
import {getAlternates} from '@/lib/metadata';
import {Breadcrumbs} from '@/components/Breadcrumbs';
import {wrapTables} from '@/lib/html';
import {wrapImages} from '@/lib/images';
import {formatLongDate} from '@/lib/date';

type Props = {params: Promise<{locale: string; slug: string}>};

// Pagini mutate în afara /legal/ → path-ul lor nou.
// Rămân randabile aici ca plasă de siguranță (redirect-ul 301 din
// next.config.ts le prinde oricum), dar NU se pre-generează, NU intră în
// sitemap și au canonical către ruta nouă — ca să nu apară conținut duplicat
// dacă vreun crawler ajunge totuși pe URL-ul vechi.
const MOVED: Record<string, string> = {despre: '/despre'};

export function generateStaticParams() {
  return pages
    .filter((p) => MOVED[p.slug] === undefined)
    .map((p) => ({locale: p.locale, slug: p.slug}));
}

function findPage(locale: string, slug: string) {
  return pages.find((p) => p.locale === locale && p.slug === slug);
}

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {locale, slug} = await params;
  const p = findPage(locale, slug);
  if (!p) return {};
  return {
    title: p.title,
    description: p.description,
    alternates: getAlternates(locale, MOVED[slug] ?? `/legal/${slug}`)
  };
}

export default function LegalPage({params}: Props) {
  const {locale, slug} = use(params);
  setRequestLocale(locale);

  const p = findPage(locale, slug);
  if (!p) notFound();

  return (
    <main className="legal" style={{maxWidth: 760, margin: '0 auto'}}>
      <Breadcrumbs
        locale={locale}
        items={[
          {name: locale === 'en' ? 'Home' : 'Acasă', path: '/'},
          {name: p.title, path: `/legal/${slug}`}
        ]}
      />
      <h1>{p.title}</h1>
      {p.updated && (
        <p style={{color: '#6f6154', fontSize: '.9rem'}}>
          {locale === 'en' ? 'Last updated' : 'Ultima actualizare'}:{' '}
          {formatLongDate(p.updated, locale) ?? p.updated}
        </p>
      )}
      {/* HTML compilat la build din markdown — fără new Function */}
      <div dangerouslySetInnerHTML={{__html: wrapImages(wrapTables(p.body))}} />
    </main>
  );
}