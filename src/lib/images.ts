// src/lib/images.ts
// Normalizarea imaginilor din corpul articolelor.
//
// Problema rezolvată aici: Velite compilează `![alt](url)` într-un `<img>` gol,
// fără width/height și fără loading. Rezultatul, verificat pe live:
//   - fiecare imagine produce layout shift (CLS) pentru că browserul nu știe
//     ce înălțime să rezerve până nu descarcă fișierul;
//   - toate imaginile se descarcă eager, inclusiv cele de la finalul unui ghid
//     de 6.000 de cuvinte pe care cititorul poate nu ajunge niciodată;
//   - nu există srcset, deci un telefon de 375px descarcă fișierul de 1200px.
//
// Cu o singură imagine per articol efectul era mic. La 2-5 imagini pe 366 de
// articole ar fi devenit cea mai mare problemă de performanță a site-ului, așa
// că normalizăm ÎNAINTE de a adăuga imaginile.

/** Lățimile pentru srcset. Coloana de text are max ~720px, deci 1440 = 2x. */
const SRCSET_WIDTHS = [600, 900, 1200, 1440];

/** Raportul fix al imaginilor din articol. 16:9 — vezi ASPECT_NOTE. */
export const FIGURE_W = 1200;
export const FIGURE_H = 675;

// ASPECT_NOTE: toate imaginile primesc același raport, tăiat de CDN-ul Unsplash
// cu `fit=crop&crop=entropy` (entropy alege zona cu cel mai mult detaliu, deci
// nu taie orbește din centru). Două motive:
//   1. width/height exacte => CLS zero, fără să știm raportul real al fiecărei
//      fotografii în momentul build-ului;
//   2. ritm vizual constant pe pagină — fotografii cu raporturi diferite una
//      sub alta arată a colaj, nu a revistă.
// Fotografiile se aleg din start în format landscape (raport 1.3–2.0), ca
// tăietura să fie blândă.

/**
 * Cele două surse de fotografii. Amândouă stau pe Imgix, deci acceptă aceiași
 * parametri de redimensionare și `auto=format` (servesc AVIF către browserele
 * care îl acceptă, WebP către restul) — verificat pe ambele.
 *
 * Unsplash e mai bun la peisaje și locuri; Pexels are mai multă variație la
 * temele abstracte (asigurări, plăți, telefon), unde Unsplash e sărac.
 */
type PhotoSource = 'unsplash' | 'pexels';
type CdnPhoto = { source: PhotoSource; pathname: string };

const CDN_PATTERNS: ReadonlyArray<[PhotoSource, RegExp]> = [
  ['unsplash', /^https:\/\/images\.unsplash\.com(\/(?:photo|premium_photo)-[^?#]+)/i],
  ['pexels', /^https:\/\/images\.pexels\.com(\/photos\/[^?#]+)/i]
];

/** Recunoaște un URL de pe oricare dintre CDN-urile noastre. */
export function matchCdnPhoto(src: string): CdnPhoto | null {
  for (const [source, re] of CDN_PATTERNS) {
    const m = src.match(re);
    if (m) return { source, pathname: m[1] };
  }
  return null;
}

/**
 * Rescrie un URL de pe CDN la parametrii noștri.
 * Orice parametri existenți (`?w=900&q=80`) sunt înlocuiți, nu completați,
 * ca să nu rămână combinații contradictorii din articolele vechi.
 */
function cdnUrl(photo: CdnPhoto, w: number): string {
  const h = Math.round((w * FIGURE_H) / FIGURE_W);
  if (photo.source === 'pexels') {
    return (
      `https://images.pexels.com${photo.pathname}` +
      `?auto=format&cs=tinysrgb&w=${w}&h=${h}&fit=crop`
    );
  }
  return (
    `https://images.unsplash.com${photo.pathname}` +
    `?w=${w}&h=${h}&fit=crop&crop=entropy&q=75&auto=format`
  );
}

/** `&#x26;` și prietenii — Velite encodează entitățile în atribute. */
function decodeEntities(s: string): string {
  return s
    .replace(/&#x26;|&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#x27;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>');
}

function escapeAttr(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function getAttr(attrs: string, name: string): string | null {
  const m = attrs.match(new RegExp(`\\b${name}\\s*=\\s*"([^"]*)"`, 'i'));
  return m ? decodeEntities(m[1]) : null;
}

/**
 * `<p><img></p>` (+ eventual `<p><em>legendă</em></p>`) => `<figure>`.
 *
 * Legenda urmează convenția deja folosită în articolele existente: paragraful
 * în italic imediat după imagine. Partea de după „ — Foto:" devine credit
 * separat, stilizat discret; dacă lipsește, figcaption are doar legenda.
 *
 * Prima imagine din articol primește loading="eager" + fetchpriority="high"
 * (e des elementul LCP); restul sunt lazy.
 */
export function wrapImages(html: string): string {
  if (!html.includes('<img')) return html;

  let index = 0;

  return html.replace(
    /<p>\s*<img\b([^>]*?)\/?>\s*<\/p>(?:\s*<p>\s*<em>([\s\S]*?)<\/em>\s*<\/p>)?/gi,
    (match, attrs: string, caption?: string) => {
      const rawSrc = getAttr(attrs, 'src');
      if (!rawSrc) return match;

      const alt = getAttr(attrs, 'alt') ?? '';
      const isFirst = index === 0;
      index += 1;

      const loading = isFirst
        ? ' loading="eager" fetchpriority="high"'
        : ' loading="lazy"';

      let imgTag: string;

      const photo = matchCdnPhoto(rawSrc);

      if (photo) {
        const srcset = SRCSET_WIDTHS.map(
          (w) => `${escapeAttr(cdnUrl(photo, w))} ${w}w`
        ).join(', ');
        imgTag =
          `<img src="${escapeAttr(cdnUrl(photo, FIGURE_W))}"` +
          ` srcset="${srcset}"` +
          ` sizes="(max-width: 768px) 100vw, 720px"` +
          ` width="${FIGURE_W}" height="${FIGURE_H}"` +
          ` alt="${escapeAttr(alt)}" decoding="async"${loading}>`;
      } else {
        // Imagini locale sau de pe alt domeniu: nu știm raportul, deci nu
        // inventăm width/height (ar deforma imaginea). Măcar lazy + decoding.
        imgTag =
          `<img src="${escapeAttr(rawSrc)}"` +
          ` alt="${escapeAttr(alt)}" decoding="async"${loading}>`;
      }

      const capHtml = buildCaption(caption);
      return `<figure class="article-figure">${imgTag}${capHtml}</figure>`;
    }
  );
}

/** Desparte „Legendă — Foto: Autor / Unsplash" în text + credit. */
function buildCaption(caption?: string): string {
  if (!caption) return '';
  const text = caption.trim();
  if (!text) return '';

  const split = text.match(/^([\s\S]*?)\s*[—–-]\s*(Foto|Photo):\s*([\s\S]+)$/i);
  if (split) {
    const body = split[1].trim();
    const credit = split[3].trim();
    const bodyHtml = body ? `${body} ` : '';
    return `<figcaption>${bodyHtml}<span class="figure-credit">${split[2]}: ${credit}</span></figcaption>`;
  }
  return `<figcaption>${text}</figcaption>`;
}
