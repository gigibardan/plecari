#!/usr/bin/env node
/**
 * images-archive.mjs
 *
 * Descarcă o copie locală a fiecărei fotografii Unsplash folosite pe site.
 *
 *   node scripts/images-archive.mjs
 *
 * De ce: licența Unsplash e irevocabilă — ce ai descărcat rămâne al tău, și
 * poate fi folosit comercial, fără permisiune. Dar un fotograf își poate
 * șterge poza de pe Unsplash oricând, iar atunci URL-ul moare și imaginea
 * din articol se rupe. Arhiva asta e singura parte care expiră: o poză
 * ștearsă azi nu mai poate fi descărcată mâine.
 *
 * Site-ul NU folosește aceste fișiere. Continuă să servească de pe CDN-ul
 * Unsplash, care e rapid și gratuit. Arhiva e doar plasa de siguranță.
 *
 * Reluabil: fișierele descărcate deja se sar, deci îl poți opri și reporni.
 */

import { existsSync, mkdirSync, writeFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { buildManifest, writeManifest, archiveUrl, ARCHIVE_DIR } from './images-manifest.mjs';

const PHOTOS_DIR = join(ARCHIVE_DIR, 'photos');
const WIDTH = 2400;          // mult peste cei 1440 la care afișăm
const CONCURRENCY = 6;       // blând cu CDN-ul lor
const RETRIES = 3;

const mb = (n) => (n / 1048576).toFixed(1);

async function download(photo) {
  const dest = join(PHOTOS_DIR, `${photo.key}.jpg`);
  if (existsSync(dest) && statSync(dest).size > 10_000) {
    return { id: photo.id, status: 'sarit', bytes: statSync(dest).size };
  }
  let lastErr;
  for (let attempt = 1; attempt <= RETRIES; attempt++) {
    try {
      const res = await fetch(archiveUrl(photo, WIDTH), { redirect: 'follow' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 10_000) throw new Error(`prea mic (${buf.length} octeți)`);
      writeFileSync(dest, buf);
      return { key: photo.key, status: 'descărcat', bytes: buf.length };
    } catch (err) {
      lastErr = err;
      if (attempt < RETRIES) await new Promise((r) => setTimeout(r, 800 * attempt));
    }
  }
  return { key: photo.key, status: 'EȘUAT', error: String(lastErr?.message || lastErr) };
}

async function run() {
  mkdirSync(PHOTOS_DIR, { recursive: true });

  const photos = buildManifest();
  writeManifest(photos);
  const bySource = photos.reduce((a, p) => ((a[p.source] = (a[p.source] || 0) + 1), a), {});
  console.log(`Inventar: ${photos.length} fotografii unice (${Object.entries(bySource).map(([s, n]) => `${s}: ${n}`).join(', ')}).`);
  console.log(`Descarc în ${PHOTOS_DIR}/ la max ${WIDTH}px...\n`);

  const results = [];
  let done = 0;
  const queue = [...photos];

  const worker = async () => {
    while (queue.length) {
      const photo = queue.shift();
      const r = await download(photo);
      results.push(r);
      done++;
      if (r.status === 'EȘUAT') {
        console.log(`  ✗ ${r.key}  ${r.error}`);
      } else if (done % 25 === 0 || done === photos.length) {
        console.log(`  ${String(done).padStart(4)}/${photos.length}`);
      }
    }
  };

  await Promise.all(Array.from({ length: CONCURRENCY }, worker));

  const ok = results.filter((r) => r.status === 'descărcat');
  const skipped = results.filter((r) => r.status === 'sarit');
  const failed = results.filter((r) => r.status === 'EȘUAT');
  const total = [...ok, ...skipped].reduce((s, r) => s + (r.bytes || 0), 0);

  console.log(`\n── gata ──`);
  console.log(`  descărcate : ${ok.length}`);
  console.log(`  deja aveam : ${skipped.length}`);
  console.log(`  eșuate     : ${failed.length}`);
  console.log(`  total pe disc: ${mb(total)} MB`);

  if (failed.length) {
    console.log(`\n⚠ Fotografii care nu s-au putut descărca:`);
    for (const f of failed) {
      const p = photos.find((x) => x.key === f.key);
      console.log(`  ${f.key}  (${f.error})`);
      console.log(`     folosită în: ${p.usedIn.slice(0, 3).join(', ')}`);
    }
    console.log(`\n  Dacă motivul e 404, poza a fost ștearsă de pe Unsplash și`);
    console.log(`  trebuie înlocuită în articolele de mai sus.`);
    process.exitCode = 1;
  }
}

run();
