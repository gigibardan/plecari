// src/lib/date.ts
// Formatare de dată fără Intl.DateTimeFormat, ca rezultatul să nu depindă de
// ce ICU are serverul de build (Cloudflare CI).

const MONTHS: Record<'ro' | 'en', string[]> = {
  ro: ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie',
       'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July',
       'August', 'September', 'October', 'November', 'December']
};

/** '2026-07-09' -> '9 iulie 2026' / '9 July 2026'. null dacă data e invalidă. */
export function formatLongDate(iso: string | undefined, locale: string): string | null {
  if (!iso) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return null;
  const l: 'ro' | 'en' = locale === 'en' ? 'en' : 'ro';
  const month = MONTHS[l][Number(m[2]) - 1];
  if (!month) return null;
  return `${Number(m[3])} ${month} ${m[1]}`;
}
