// src/components/ArticleAuthor.tsx
// Semnătura autorului pe articole.
//
// De ce există: schema declara corect `author: Gigi Bardan`, dar PAGINA nu
// spunea nicăieri cine a scris-o — fără nume, fără dată, fără <time>. Google
// compară structured data cu ce vede efectiv în pagină, iar pe un site de
// afiliere pragul E-E-A-T e mai ridicat.
//
// Datele sunt formatate prin formatLongDate (src/lib/date.ts), nu cu
// Intl.DateTimeFormat, ca rezultatul să nu depindă de ICU-ul serverului.

import { formatLongDate } from '@/lib/date';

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
  const published = formatLongDate(datePublished, l);
  // Nu afișăm "Actualizat" când e aceeași zi cu publicarea: 78 de articole nu au
  // dateModified, iar o dată de actualizare inventată e un semnal fals.
  const updated =
    dateModified && dateModified !== datePublished ? formatLongDate(dateModified, l) : null;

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
