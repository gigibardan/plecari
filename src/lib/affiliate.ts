// src/lib/affiliate.ts
//
// Post-procesare pentru linkurile de afiliere din corpul articolelor.
// Velite randează markdown-ul în HTML simplu: `[text](url)` devine
// `<a href="url">text</a>`, fără rel și fără target. Aici reparăm asta și
// scoatem în evidență cele două tipare pe care Gigi le scrie ca îndemn.
//
// Trei treceri, în ordinea asta:
//   1. blockquote cu emoji  -> card de recomandare
//   2. paragraf-CTA         -> bloc cu buton
//   3. restul linkurilor    -> primesc doar rel/target, rămân text în frază
//
// Principiu: dacă un tipar nu se potrivește exact, îl lăsăm neatins.
// Mai bine un link nestilizat decât un paragraf stricat.

/** Gazdele partenerilor. Orice link către ele e link de afiliere. */
const AFFILIATE_HOSTS = [
  'tpo.mx',
  'tpwgt.com',
  'tp.media',
  'getyourguide.com',
  'booking.com',
  'airalo.com',
  'aviasales.com',
  'aviasales.ro',
  'ekta.eu',
  'ekta.ro',
  'cruisedirect.com',
  // rețeaua CJ Affiliate
  'anrdoezrs.net',
  'tkqlhce.com',
  'kqzyfj.com',
  'jdoqocy.com',
  'dpbolvw.net'
];

const AFFILIATE_RE = new RegExp(
  '^https?://([a-z0-9-]+\\.)*(' +
    AFFILIATE_HOSTS.map((h) => h.replace(/\./g, '\\.')).join('|') +
    ')(/|\\?|$)',
  'i'
);

export function isAffiliateHref(href: string): boolean {
  return AFFILIATE_RE.test(href.trim());
}

const REL = 'sponsored nofollow noopener';

/** Emoji de început de rând, folosit ca semnal că blockquote-ul e o recomandare. */
const LEADING_EMOJI =
  /^<p>\s*([\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2190}-\u{21FF}\u{2B00}-\u{2BFF}][\u{FE0F}\u{200D}\u{1F300}-\u{1FAFF}]*)\s*/u;

const ARROW = '<span class="affiliate-button-arrow" aria-hidden="true">→</span>';

/**
 * Adaugă rel/target pe linkurile de afiliere care nu au deja rel.
 * Nu schimbă nimic vizual — linkurile din mijlocul frazei rămân text.
 */
export function markAffiliateLinks(html: string): string {
  return html.replace(
    /<a\s+([^>]*?)href="([^"]+)"([^>]*)>/gi,
    (tag, before: string, href: string, after: string) => {
      if (!isAffiliateHref(href)) return tag;
      if (/\brel\s*=/i.test(tag)) return tag;
      const target = /\btarget\s*=/i.test(tag) ? '' : ' target="_blank"';
      return `<a ${before}href="${href}"${after}${target} rel="${REL}">`;
    }
  );
}

/**
 * Paragraf care e doar un îndemn: `**[Etichetă](link)** — explicație scurtă.`
 *
 * `<strong>` trebuie să conțină EXCLUSIV linkul. Dacă mai are text în el
 * (`**[Asigurarea](link) e obligatorie.** Urmează un paragraf...`) atunci nu
 * e un buton, e o frază — o lăsăm în pace.
 */
function buildCtaBlocks(html: string): string {
  return html.replace(
    /<p><strong><a href="([^"]+)"[^>]*>([^<]+)<\/a><\/strong>([^<]{0,200}?)<\/p>/g,
    (match, href: string, label: string, trailing: string) => {
      if (!isAffiliateHref(href)) return match;

      // „— explicație", „- explicație", „: explicație" -> doar explicația
      const note = trailing.replace(/^[\s–—:-]+/, '').trim();

      const button =
        `<a class="affiliate-button" href="${href}" target="_blank" rel="${REL}">` +
        `${label.trim()}${ARROW}</a>`;

      return (
        '<div class="aff-cta">' +
        button +
        (note ? `<p class="aff-cta-note">${note}</p>` : '') +
        '</div>'
      );
    }
  );
}

/**
 * Blockquote în care FIECARE paragraf începe cu emoji și există cel puțin un
 * link de afiliere -> card de recomandare.
 *
 * Textul rândului rămâne exact cum a fost scris (inclusiv ce vine după link,
 * de genul „cu codul EKAA80H pentru 15% reducere"). Schimbăm doar ambalajul:
 * emoji-ul devine insignă, iar linkul de afiliere devine acțiune vizibilă.
 * Nu scoatem linkul din frază — ar rupe înțelesul.
 */
function buildCards(html: string, locale: string): string {
  const label = locale === 'en' ? 'Recommended' : 'Recomandare';

  return html.replace(
    /<blockquote>\s*([\s\S]*?)\s*<\/blockquote>/g,
    (match, inner: string) => {
      const paragraphs = inner.match(/<p>[\s\S]*?<\/p>/g);
      if (!paragraphs || paragraphs.length === 0) return match;

      // toate rândurile trebuie să înceapă cu emoji
      if (!paragraphs.every((p) => LEADING_EMOJI.test(p))) return match;
      // și trebuie să existe măcar un link de afiliere
      const hrefs = [...inner.matchAll(/<a href="([^"]+)"/g)].map((m) => m[1]);
      if (!hrefs.some(isAffiliateHref)) return match;

      const rows = paragraphs
        .map((p) => {
          const emoji = p.match(LEADING_EMOJI)![1];
          const body = p
            .replace(LEADING_EMOJI, '')
            .replace(/<\/p>$/, '')
            .trim();
          const styled = body.replace(
            /<a href="([^"]+)"([^>]*)>([\s\S]*?)<\/a>/g,
            (a, href: string, attrs: string, text: string) =>
              isAffiliateHref(href)
                ? `<a class="aff-link" href="${href}"${attrs} target="_blank" rel="${REL}">${text}</a>`
                : a
          );
          return (
            '<li class="aff-card-row">' +
            `<span class="aff-card-icon" aria-hidden="true">${emoji}</span>` +
            `<span class="aff-card-text">${styled}</span>` +
            '</li>'
          );
        })
        .join('');

      return (
        '<aside class="aff-card">' +
        `<p class="aff-card-label">${label}</p>` +
        `<ul class="aff-card-list">${rows}</ul>` +
        '</aside>'
      );
    }
  );
}

/**
 * Blockquote-urile alăturate devin carduri alăturate, fiecare cu eticheta lui —
 * trei „Recomandare" unul sub altul arată mecanic. Le unim într-un singur card
 * cu mai multe rânduri.
 */
function mergeAdjacentCards(html: string): string {
  const JOIN =
    /<\/ul><\/aside>\s*<aside class="aff-card"><p class="aff-card-label">[^<]*<\/p><ul class="aff-card-list">/g;
  let out = html;
  let previous: string;
  do {
    previous = out;
    out = out.replace(JOIN, '');
  } while (out !== previous);
  return out;
}

/** Trecerea completă. Ordinea contează: blocurile înainte de marcarea generală. */
export function wrapAffiliate(html: string, locale: string): string {
  if (!html.includes('<a ')) return html;
  return markAffiliateLinks(
    buildCtaBlocks(mergeAdjacentCards(buildCards(html, locale)))
  );
}
