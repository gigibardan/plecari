#!/usr/bin/env node
/**
 * images-check.mjs
 *
 * Verifică dacă toate fotografiile Unsplash folosite pe site mai sunt vii.
 *
 *   node scripts/images-check.mjs
 *
 * Verifică EXACT URL-ul pe care îl servește site-ul (aceleași dimensiuni și
 * parametri ca în src/lib/images.ts), nu doar dacă există poza. O imagine
 * ruptă într-un articol nu se vede într-un audit de linkuri obișnuit — se
 * vede doar aici, sau de către vizitator.
 *
 * Ieșire: 0 dacă totul e în regulă, 1 dacă s-a stricat ceva.
 * Bun de pus într-o rulare lunară.
 */

import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { buildManifest, viewUrl, VIEW_W, VIEW_H, ARCHIVE_DIR } from './images-manifest.mjs';

const CONCURRENCY = 8;
const TIMEOUT_MS = 15000;

async function check(photo) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(viewUrl(photo), {
      method: 'GET',
      headers: { Range: 'bytes=0-2048' }, // doar începutul, nu toată poza
      signal: ctrl.signal
    });
    clearTimeout(t);
    if (!res.ok && res.status !== 206) {
      return { ...photo, ok: false, reason: `HTTP ${res.status}` };
    }
    const type = res.headers.get('content-type') || '';
    if (!type.startsWith('image/')) {
      return { ...photo, ok: false, reason: `tip neașteptat: ${type}` };
    }
    return { ...photo, ok: true };
  } catch (err) {
    clearTimeout(t);
    return { ...photo, ok: false, reason: String(err?.message || err) };
  }
}

async function run() {
  const photos = buildManifest();
  console.log(`Verific ${photos.length} fotografii la ${VIEW_W}×${VIEW_H}...\n`);

  const results = [];
  const queue = [...photos];
  let done = 0;

  const worker = async () => {
    while (queue.length) {
      const r = await check(queue.shift());
      results.push(r);
      done++;
      if (done % 50 === 0 || done === photos.length) {
        console.log(`  ${String(done).padStart(4)}/${photos.length}`);
      }
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));

  const broken = results.filter((r) => !r.ok);

  console.log(`\n── rezultat ──`);
  console.log(`  în regulă : ${results.length - broken.length}`);
  console.log(`  stricate  : ${broken.length}`);

  if (!broken.length) {
    console.log(`\n✅ Toate fotografiile se încarcă. Nimic de făcut.`);
    return;
  }

  console.log(`\n⚠ FOTOGRAFII STRICATE — trebuie înlocuite:\n`);
  for (const b of broken) {
    const copie = join(ARCHIVE_DIR, 'photos', `${b.key}.jpg`);
    const amCopie = existsSync(copie);
    console.log(`  ${b.key}  [${b.source}]`);
    console.log(`     motiv     : ${b.reason}`);
    console.log(`     apare în  : ${b.usedIn.join(', ')}`);
    console.log(`     copie local: ${amCopie ? `DA → ${copie}` : 'NU (pierdută definitiv)'}`);
    if (b.alts.length) console.log(`     descriere : ${b.alts[0]}`);
    console.log('');
  }
  console.log(`  Pentru fiecare: ori urci copia locală pe R2 și schimbi URL-ul,`);
  console.log(`  ori cauți altă fotografie pe Unsplash și o înlocuiești în articol.`);
  process.exitCode = 1;
}

run();
