#!/usr/bin/env node

/**
 * generate-index.js
 * Scrie .velite/articles-index.json — toate articolele FĂRĂ câmpul `body`.
 *
 * Rulează DUPĂ `velite`, ÎNAINTE de `next build`.
 *
 * De ce există:
 * `.velite/articles.json` conține HTML-ul complet al fiecărui articol (~7,6 MB).
 * Un JSON importat nu poate fi scuturat pe câmpuri, așa că orice fișier care
 * face `import { articles }` trage tot HTML-ul în bundle-ul serverului — chiar
 * dacă folosește doar `slug` și `locale`. Așa au ajuns datele articolelor să
 * fie împachetate de DOUĂ ori în Workerul de Cloudflare (sitemap-ul într-un
 * chunk, hreflang-ul în altul), adică 86% din cele 7,25 MB ale lui.
 *
 * Indexul ăsta păstrează fix aceleași obiecte, minus `body`: 0,17 MB în loc de
 * 9,67 MB. Nu se pierde niciun câmp, deci nimic din ce ține de SEO nu se poate
 * schimba — singurul consumator real al lui `body` e pagina de articol, care
 * continuă să importe datele complete.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const SRC = resolve('.velite/articles.json');
const DST = resolve('.velite/articles-index.json');

const articles = JSON.parse(readFileSync(SRC, 'utf-8'));

// `wordCount` se calculează AICI, din body, înainte să-l aruncăm — pagina de
// căutare afișează timpul de citire și altfel ar avea nevoie de corpul întreg.
const index = articles.map(({ body, ...rest }) => ({
  ...rest,
  wordCount: body ? Math.round(body.replace(/<[^>]+>/g, '').length / 5) : undefined
}));

writeFileSync(DST, JSON.stringify(index), 'utf-8');

const mb = (n) => (n / 1048576).toFixed(2);
console.log(
  `✅ articles-index.json  ${mb(readFileSync(SRC).length)} MB → ${mb(
    readFileSync(DST).length
  )} MB  (${index.length} articole, fără body)`
);
