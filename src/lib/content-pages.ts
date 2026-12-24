// src/lib/content-pages.ts
//
// Paginile statice (legal, despre) importate DIRECT din JSON-ul lor.
//
// `@/lib/content` reexportă și `articles`, deci oricine cere doar `pages` de
// acolo trage în bundle și cele ~9,8 MB ale articolelor. Fișierul ăsta rupe
// legătura: pages.json are 49 KB și atât ajunge în chunk.

import pagesData from '@velite/pages.json';

export type PageDoc = (typeof pagesData)[number];

export const pages = pagesData;
