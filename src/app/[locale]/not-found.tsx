// src/app/[locale]/not-found.tsx
// Pagina 404 brandată, bilingvă RO/EN.
//
// Trăiește ÎN segmentul [locale], deci Next o randează în interiorul lui
// [locale]/layout.tsx și primește automat header, footer și fonturi. Fără ea,
// orice URL greșit cădea pe 404-ul default al lui Next: ecran negru, text în
// engleză, fără navigație. (O variantă în src/app/not-found.tsx n-ar fi ajutat:
// proiectul nu are src/app/layout.tsx, deci ar fi rămas tot fără layout.)
//
// ATENȚIE — două capcane verificate pe build, nu presupuse:
//  1. Fișierul trebuie să rămână Server Component. Cu 'use client' pus aici,
//     Next 16 îl ignoră complet și revine la 404-ul lui default.
//  2. Din același motiv limba vine din getLocale(), nu dintr-un hook client.
//     E în try/catch: dacă în vreun context contextul de request lipsește,
//     cădem pe 'ro' și tot servim pagina brandată, nu ecranul negru.

import { VERTICALS } from '@/config/verticals';
import { getLocale } from 'next-intl/server';

export default async function NotFound() {
  let locale = 'ro';
  try {
    locale = await getLocale();
  } catch {
    locale = 'ro';
  }
  const en = locale === 'en';

  return (
    <main className="nf">
      {/* not-found.tsx nu suporta generateMetadata in App Router.
          <meta> se ridica in <head> prin React 19 si functioneaza, dar <title>
          NU: Next emite deja unul din metadata layout-ului, iar React nu adauga
          al doilea — verificat pe build, tab-ul ramanea "Plecări". Singura cale
          din server component e sa-l setam dupa hidratare. */}
      <meta name="robots" content="noindex, follow" />
      <script
        dangerouslySetInnerHTML={{
          __html: `document.title=${JSON.stringify(
            en ? 'Page not found — Plecări' : 'Pagina nu a fost găsită — Plecări'
          )}`
        }}
      />
      <div className="nf-inner">
        <p className="nf-code" aria-hidden="true">
          404
        </p>

        <h1 className="nf-title">
          {en ? 'This page has already left' : 'Pagina asta a plecat deja'}
        </h1>

        <p className="nf-sub">
          {en
            ? 'We could not find what you were looking for. It may have moved, or the link may be wrong — but there is plenty left to explore.'
            : 'Nu am găsit ce căutai. Poate s-a mutat, poate linkul e greșit — dar mai sunt multe de explorat.'}
        </p>

        <div className="nf-actions">
          <a href={`/${locale}`} className="nf-btn nf-btn--primary">
            {en ? 'Back home' : 'Înapoi acasă'}
          </a>
          <a href={`/${locale}/search`} className="nf-btn">
            {en ? 'Search the guides' : 'Caută în ghiduri'}
          </a>
        </div>

        <p className="nf-label">
          {en ? 'Or pick a section' : 'Sau alege o secțiune'}
        </p>

        <ul className="nf-verticals">
          {VERTICALS.map((v) => (
            <li key={v.slug}>
              <a href={`/${locale}/${v.slug}`}>{en ? v.label.en : v.label.ro}</a>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
