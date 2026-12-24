// src/lib/content-index.ts
//
// Indexul articolelor FĂRĂ `body`, generat de scripts/generate-index.js.
//
// ATENȚIE la importuri: acest fișier NU are voie să importe nimic din
// `@velite/index` sau `@/lib/content` — ambele reexportă `articles.json`
// întreg (~9,8 MB cu tot cu HTML), iar bundler-ul le trage în chunk chiar
// și pentru un `import type`. Tipul se derivă din JSON-ul propriu.
//
// De folosit oriunde e nevoie doar de metadate: sitemap, hreflang, listări.
// Singurul loc care are nevoie de `body` e pagina de articol, care importă
// în continuare `@/lib/content`.

import indexData from '@velite/articles-index.json';

/** Un articol fără corpul HTML. Toate celelalte câmpuri sunt neatinse. */
export type ArticleIndex = (typeof indexData)[number];

export const articlesIndex = indexData;

/**
 * Varianta pentru pagina de căutare. `wordCount` e precalculat la build în
 * scripts/generate-index.js, deci aici nu mai e nevoie de `body`.
 */
export const articlesLight = articlesIndex.map((a) => ({
  title: a.title,
  description: a.description,
  vertical: a.vertical,
  slug: a.slug,
  locale: a.locale,
  datePublished: a.datePublished,
  dateModified: a.dateModified,
  wordCount: a.wordCount
}));
