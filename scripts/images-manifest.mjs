#!/usr/bin/env node
/**
 * images-manifest.mjs
 *
 * Construiește inventarul tuturor fotografiilor Unsplash folosite pe site.
 * Nu are nevoie de rețea — citește doar fișierele din proiect.
 *
 * Două surse:
 *   1. content/articles/*.mdx  — imaginile din articole, scrise ca ![alt](url)
 *   2. src/**\/*.tsx           — fotografiile puse direct în cod (fundalurile
 *                                de pe homepage, widgetul de croaziere)
 *
 * Rulează singur:   node scripts/images-manifest.mjs
 * Sau e importat de images-archive.mjs și images-check.mjs.
 */

import { readFileSync, writeFileSync, readdirSync, mkdirSync, statSync } from 'node:fs';
import { join, basename, relative } from 'node:path';

export const ARCHIVE_DIR = 'image-archive';
export const MANIFEST = join(ARCHIVE_DIR, 'manifest.json');

const IMG_MD = /!\[([^\]]*)\]\((https:\/\/images\.unsplash\.com\/([^)?\s]+)[^)]*)\)/;
const IMG_ANY = /https:\/\/images\.unsplash\.com\/(photo-[A-Za-z0-9_-]+)/g;
const CREDIT = /—\s*(?:Foto|Photo):\s*([^/\n*]+?)\s*\/\s*Unsplash/i;

function walk(dir, exts, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, exts, out);
    else if (exts.some((e) => name.endsWith(e))) out.push(p);
  }
  return out;
}

export function buildManifest() {
  /** @type {Map<string, {id:string,path:string,credit:string|null,alts:string[],usedIn:string[]}>} */
  const photos = new Map();

  const add = (id, { alt, credit, where }) => {
    if (!photos.has(id)) {
      photos.set(id, { id, path: `/${id}`, credit: null, alts: [], usedIn: [] });
    }
    const rec = photos.get(id);
    if (credit && !rec.credit) rec.credit = credit;
    if (alt && !rec.alts.includes(alt)) rec.alts.push(alt);
    if (where && !rec.usedIn.includes(where)) rec.usedIn.push(where);
  };

  // 1. articolele
  for (const file of walk('content', ['.mdx'])) {
    const lines = readFileSync(file, 'utf-8').split('\n');
    const where = basename(file);
    lines.forEach((line, i) => {
      const m = IMG_MD.exec(line);
      if (!m) return;
      const [, alt, , path] = m;
      const id = path.split('/').pop().split('?')[0];
      // creditul stă în paragraful italic de sub imagine
      let credit = null;
      for (let j = i + 1; j < Math.min(i + 4, lines.length); j++) {
        const c = CREDIT.exec(lines[j]);
        if (c) { credit = c[1].trim(); break; }
      }
      add(id, { alt, credit, where });
    });
  }

  // 2. fotografiile scrise direct în cod
  for (const file of walk('src', ['.tsx', '.ts'])) {
    const txt = readFileSync(file, 'utf-8');
    // sărim peste lib/images.ts (construiește URL-uri, nu conține fotografii)
    if (file.includes('images.ts')) continue;
    for (const m of txt.matchAll(IMG_ANY)) {
      add(m[1], { alt: null, credit: null, where: relative('.', file) });
    }
  }

  return [...photos.values()].sort((a, b) => a.id.localeCompare(b.id));
}

export function writeManifest(list) {
  mkdirSync(ARCHIVE_DIR, { recursive: true });
  writeFileSync(
    MANIFEST,
    JSON.stringify({ generat: new Date().toISOString(), fotografii: list }, null, 2),
    'utf-8'
  );
}

export function readManifest() {
  return JSON.parse(readFileSync(MANIFEST, 'utf-8')).fotografii;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const list = buildManifest();
  writeManifest(list);
  const inArticles = list.filter((p) => p.usedIn.some((u) => u.endsWith('.mdx')));
  const inCode = list.filter((p) => p.usedIn.some((u) => u.startsWith('src')));
  console.log(`✅ ${MANIFEST}`);
  console.log(`   fotografii unice   : ${list.length}`);
  console.log(`   folosite în articole: ${inArticles.length}`);
  console.log(`   scrise în cod       : ${inCode.length}`);
  console.log(`   fără credit fotograf: ${list.filter((p) => !p.credit).length}`);
}
