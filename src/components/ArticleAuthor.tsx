// src/components/ArticleAuthor.tsx
// Semnătura autorului pe articole.
//
// De ce există: schema declara corect `author: Gigi Bardan`, dar PAGINA nu
// spunea nicăieri cine a scris-o — fără nume, fără dată, fără <time>. Google
// compară structured data cu ce vede efectiv în pagină, iar pe un site de
// afiliere pragul E-E-A-T e mai ridicat.
//
// Datele sunt formatate cu un tabel de luni, nu cu Intl.DateTimeFormat,
// ca rezultatul să nu depindă de ce ICU are serverul de build.

const MONTHS: Record<'ro' | 'en', string[]> = {
  ro: ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie',
       'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July',
       'August', 'September', 'October', 'November', 'December']
};

/** '2026-07-09' -> '9 iulie 2026' / '9 July 2026'. Întoarce null dacă data e invalidă. */
function formatDate(iso: string | undefined, l: 'ro' | 'en') {
  if (!iso) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return null;
  const month = MONTHS[l][Number(m[2]) - 1];
  if (!month) return null;
  return `${Number(m[3])} ${month} ${m[1]}`;
}

export function ArticleByline({
  locale,
  datePublished,
  dateModified
}: {
  locale: string;
  datePublished?: string;
  dateModified?: string;
}) {
  const l: 'ro' | 'en' = locale === 'en' ? 'en' : 'ro';
  const published = formatDate(datePublished, l);
  // Nu afișăm "Actualizat" când e aceeași zi cu publicarea: 78 de articole nu au
  // dateModified, iar o dată de actualizare inventată e un semnal fals.
  const updated =
    dateModified && dateModified !== datePublished ? formatDate(dateModified, l) : null;

  return (
    <p className="article-byline">
      <span>
        {l === 'en' ? 'by' : 'de'}{' '}
        <a href={`/${locale}/despre`} rel="author" className="article-byline-author">
          Gigi Bardan
        </a>
      </span>
      {published && (
        <>
          <span className="article-byline-dot" aria-hidden="true">·</span>
          <span>
            {l === 'en' ? 'Published' : 'Publicat'}{' '}
            <time dateTime={datePublished}>{published}</time>
          </span>
        </>
      )}
      {updated && (
        <>
          <span className="article-byline-dot" aria-hidden="true">·</span>
          <span>
            {l === 'en' ? 'Updated' : 'Actualizat'}{' '}
            <time dateTime={dateModified}>{updated}</time>
          </span>
        </>
      )}
    </p>
  );
}

export function AuthorBox({ locale }: { locale: string }) {
  const en = locale === 'en';
  return (
    <aside className="author-box">
      <img
        src="/gigi-bardan.webp"
        alt="Gigi Bardan"
        width={56}
        height={56}
        loading="lazy"
        className="author-box-photo"
      />
      <div>
        <p className="author-box-name">Gigi Bardan</p>
        <p className="author-box-bio">
          {en
            ? 'I write and regularly update the guides on Plecări.com, focusing on clear information verified from official sources so you can plan your trip without the guesswork.'
            : 'Scriu și actualizez constant ghidurile de pe Plecări.com, cu focus pe informații clare și verificate din surse oficiale, ca să îți poți planifica drumul fără bătăi de cap.'}
        </p>
        <a className="author-box-link" href={`/${locale}/despre`}>
          {en ? 'About me and the project' : 'Despre mine și proiect'} →
        </a>
      </div>
    </aside>
  );
}
