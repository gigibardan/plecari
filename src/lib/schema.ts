// src/lib/schema.ts
// Generatoare JSON-LD. Le folosesc componentele ca să injecteze schema.org
// pe fiecare pagină -> indexare + citabilitate AI "din construcție".
import {SITE_URL, SITE_NAME} from '@/config/site';

type FaqItem = {question: string; answer: string};

// Autorul site-ului. `@id` e IDENTIC cu Person-ul din pagina Despre
// (content/pages/despre.*.mdx), ca Google să lege autorul fiecărui articol de
// entitatea din pagina de autor, în loc să vadă două persoane fără legătură
// care se întâmplă să aibă același nume.
const AUTHOR_PERSON = {
  '@type': 'Person' as const,
  '@id': `${SITE_URL}/#gigi-bardan`,
  name: 'Gigi Bardan',
  url: `${SITE_URL}/ro/despre`,
  // Aceleasi valori ca Person-ul din content/pages/despre.*.mdx. Au acelasi
  // `@id`, deci Google le uneste intr-o singura entitate; repetate aici,
  // fiecare articol duce semnalul mai departe, nu doar pagina Despre.
  image: `${SITE_URL}/gigi-bardan.webp`,
  sameAs: [
    'https://www.jinfotours.ro/experiente/autor/gigi-bardan/',
    'https://www.arkyedu.com/despre/'
  ]
};

// `logo.png` NU există în /public — trimitea la 404 în schema de pe fiecare
// pagină. Folosim iconița de 512×512 care există, peste minimul cerut de Google.
const PUBLISHER = {
  '@type': 'Organization' as const,
  '@id': `${SITE_URL}/#organization`,
  name: SITE_NAME,
  logo: {
    '@type': 'ImageObject' as const,
    url: `${SITE_URL}/web-app-manifest-512x512.png`
  }
};

export function organizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    // `@id` ca paginile care scriu {"@id": ".../#organization"} să se lege de
    // organizația asta, nu să lase o referință în aer.
    '@id': `${SITE_URL}/#organization`,
    name: SITE_NAME,
    url: SITE_URL,
    logo: `${SITE_URL}/web-app-manifest-512x512.png`,
    founder: AUTHOR_PERSON
  };
}

export function articleSchema(opts: {
  title: string;
  description: string;
  urlPath: string;
  datePublished: string;
  dateModified?: string;
  author?: string;
  image?: string;
  locale?: string;
}) {
  const url = `${SITE_URL}${opts.urlPath}`;
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: opts.title,
    description: opts.description,
    url,
    // `mainEntityOfPage` leaga articolul de pagina pe care sta, `isPartOf` de
    // site. Fara ele, Article-ul statea suspendat, fara legatura cu WebSite-ul
    // si Organization-ul declarate pe aceeasi pagina.
    mainEntityOfPage: {'@type': 'WebPage', '@id': url},
    isPartOf: {'@id': `${SITE_URL}/#website`},
    inLanguage: opts.locale === 'en' ? 'en-US' : 'ro-RO',
    datePublished: opts.datePublished,
    dateModified: opts.dateModified ?? opts.datePublished,
    author: opts.author
      ? {'@type': 'Person', name: opts.author}
      : AUTHOR_PERSON,
    publisher: PUBLISHER,
    ...(opts.image ? {image: opts.image} : {})
  };
}

export function faqSchema(items: FaqItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((it) => ({
      '@type': 'Question',
      name: it.question,
      acceptedAnswer: {'@type': 'Answer', text: it.answer}
    }))
  };
}

export function breadcrumbSchema(items: {name: string; path: string}[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.name,
      item: `${SITE_URL}${it.path}`
    }))
  };
}

// ── SCHEME PENTRU AFILIERE ȘI MONETIZARE ──

export function productOfferSchema(opts: {
  name: string;
  description: string;
  price?: string;
  currency?: string;
  url: string;
  image?: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: opts.name,
    description: opts.description,
    ...(opts.image ? {image: opts.image} : {}),
    ...(opts.price && opts.currency
      ? {
          offers: {
            '@type': 'Offer',
            price: opts.price,
            priceCurrency: opts.currency,
            url: opts.url,
            availability: 'https://schema.org/InStock'
          }
        }
      : {})
  };
}

export function touristTripSchema(opts: {
  name: string;
  description: string;
  itinerary?: string[];
  providerName?: string;
  url: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'TouristTrip',
    name: opts.name,
    description: opts.description,
    ...(opts.providerName
      ? {
          provider: {
            '@type': 'Organization',
            name: opts.providerName
          }
        }
      : {}),
    ...(opts.itinerary && opts.itinerary.length > 0
      ? {
          itinerary: {
            '@type': 'ItemList',
            itemListElement: opts.itinerary.map((stop, i) => ({
              '@type': 'ListItem',
              position: i + 1,
              name: stop
            }))
          }
        }
      : {}),
    offers: {
      '@type': 'Offer',
      url: opts.url
    }
  };
}

export function websiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    // `@id` ca articolele sa se poata lega de site prin isPartOf, in loc sa
    // lase o referinta in aer.
    '@id': `${SITE_URL}/#website`,
    name: SITE_NAME,
    url: SITE_URL,
    inLanguage: ['ro', 'en'],
    potentialAction: {
      '@type': 'SearchAction',
      // Era /ro/zboruri?q= — hub-ul de zboruri nu citeste ?q, deci sitelinks
      // searchbox trimitea in gol. Pagina de cautare e /ro/search.
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${SITE_URL}/ro/search?q={search_term_string}`
      },
      'query-input': 'required name=search_term_string'
    }
  };
}