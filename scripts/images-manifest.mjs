#!/usr/bin/env node
/**
 * images-manifest.mjs
 *
 * Construiește inventarul tuturor fotografiilor folosite pe site.
 * Nu are nevoie de rețea — citește doar fișierele din proiect.
 *
 * Două surse de fotografii, amândouă pe Imgix:
 *   - images.unsplash.com  — peisaje, locuri, arhitectură
 *   - images.pexels.com    — teme abstracte (asigurări, plăți, telefon)
 *
 * Două locuri unde apar:
 *   1. content/articles/*.mdx  — scrise ca ![alt](url)
 *   2. src/**\/*.tsx           — fundalurile de pe homepage, widgetul de croaziere
 *
 * Rulează singur:   node scripts/images-manifest.mjs
 * Sau e importat de images-archive.mjs și images-check.mjs.
 */

import { readFileSync, writeFileSync, readdirSync, mkdirSync, statSync } from 'node:fs';
import { join, basename, relative } from 'node:path';

export const ARCHIVE_DIR = 'image-archive';
export const MANIFEST = join(ARCHIVE_DIR, 'manifest.json');

/** Raportul la care afișăm — ține pas cu FIGURE_W/FIGURE_H din src/lib/images.ts */
export const VIEW_W = 1200;
export const VIEW_H = 675;

const CREDIT = /—\s*(?:Foto|Photo):\s*([^/\n*]+?)\s*\/\s*(Unsplash|Pexels)/i;

/** ![alt](url) cu oricare dintre cele două CDN-uri */
const IMG_MD =
  /!\[([^\]]*)\]\((https:\/\/images\.(?:unsplash|pexels)\.com\/[^)\s?]+)[^)]*\)/;

/** URL de CDN oriunde în text (pentru fișierele .tsx) */
const IMG_ANY =
  /https:\/\/images\.(?:unsplash|pexels)\.com\/(?:photo-[A-Za-z0-9_-]+|photos\/[0-9]+\/[A-Za-z0-9._-]+)/g;

/**
 * Dintr-un URL scoate: sursa, calea de pe CDN și o cheie unică,
 * folosibilă ca nume de fișier.
 *
 * Cheile Unsplash rămân exact ID-ul fotografiei („photo-1234…"), ca
 * fișierele deja descărcate să nu trebuiască redescărcate.
 */
export function parsePhotoUrl(url) {
  const uns = url.match(/^https:\/\/images\.unsplash\.com\/((?:photo|premium_photo)-[A-Za-z0-9_-]+)/i);
  if (uns) {
    return { source: 'unsplash', pathname: `/${uns[1]}`, key: uns[1] };
  }
  const pex = url.match(/^https:\/\/images\.pexels\.com\/(photos\/([0-9]+)\/[A-Za-z0-9._-]+)/i);
  if (pex) {
    return { source: 'pexels', pathname: `/${pex[1]}`, key: `pexels-${pex[2]}` };
  }
  return null;
}

/** URL-ul exact pe care îl servește site-ul, la dimensiunea cerută. */
export function viewUrl(photo, w = VIEW_W, h = VIEW_H) {
  if (photo.source === 'pexels') {
    return `https://images.pexels.com${photo.pathname}?auto=format&cs=tinysrgb&w=${w}&h=${h}&fit=crop`;
  }
  return `https://images.unsplash.com${photo.pathname}?w=${w}&h=${h}&fit=crop&crop=entropy&q=75&auto=format`;
}

/** URL pentru arhivă: cât mai mare, fără tăiere. */
export function archiveUrl(photo, w = 2400) {
  if (photo.source === 'pexels') {
    return `https://images.pexels.com${photo.pathname}?auto=compress&cs=srgb&w=${w}&fit=max`;
  }
  return `https://images.unsplash.com${photo.pathname}?w=${w}&q=85&fm=jpg&fit=max`;
}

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
  const photos = new Map();

  const add = (parsed, { alt, credit, where }) => {
    if (!photos.has(parsed.key)) {
      photos.set(parsed.key, {
        key: parsed.key,
        source: parsed.source,
        pathname: parsed.pathname,
        credit: null,
        alts: [],
        usedIn: []
      });
    }
    const rec = photos.get(parsed.key);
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
      const parsed = parsePhotoUrl(m[2]);
      if (!parsed) return;
      // creditul stă în paragraful italic de sub imagine
      let credit = null;
      for (let j = i + 1; j < Math.min(i + 4, lines.length); j++) {
        const c = CREDIT.exec(lines[j]);
        if (c) { credit = c[1].trim(); break; }
      }
      add(parsed, { alt: m[1], credit, where });
    });
  }

  // 2. fotografiile scrise direct în cod
  for (const file of walk('src', ['.tsx', '.ts'])) {
    if (file.includes('images.ts')) continue; // construiește URL-uri, nu conține fotografii
    const txt = readFileSync(file, 'utf-8');
    for (const m of txt.matchAll(IMG_ANY)) {
      const parsed = parsePhotoUrl(m[0]);
      if (parsed) add(parsed, { alt: null, credit: null, where: relative('.', file) });
    }
  }

  return [...photos.values()].sort((a, b) => a.key.localeCompare(b.key));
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
  const bySource = list.reduce((acc, p) => ((acc[p.source] = (acc[p.source] || 0) + 1), acc), {});
  console.log(`✅ ${MANIFEST}`);
  console.log(`   fotografii unice    : ${list.length}`);
  for (const [s, n] of Object.entries(bySource)) console.log(`     ${s.padEnd(9)}: ${n}`);
  console.log(`   folosite în articole: ${list.filter((p) => p.usedIn.some((u) => u.endsWith('.mdx'))).length}`);
  console.log(`   scrise în cod       : ${list.filter((p) => p.usedIn.some((u) => u.startsWith('src'))).length}`);
  console.log(`   fără credit fotograf: ${list.filter((p) => !p.credit).length}`);
}
