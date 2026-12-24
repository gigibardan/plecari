// src/components/Footer.tsx
import {Link} from '@/i18n/navigation';
import {VERTICALS} from '@/config/verticals';

/**
 * Verticalele pe care omul le folosește ca să rezerve ceva concret.
 * Restul (inspirație, ghiduri tematice) intră automat în a doua coloană —
 * așa, o verticală nouă adăugată în config apare în footer fără să mai
 * umble nimeni aici.
 */
const BOOKING_SLUGS = [
  'zboruri',
  'cazari',
  'asigurari',
  'inchirieri-auto',
  'esim-roaming'
];

/** Partenerii cu care lucrăm efectiv. Doar nume, fără logo-uri (sunt mărci
 *  înregistrate), dar enumerate pe față — susțin declarația de afiliere. */
const PARTNERS = [
  'Booking.com',
  'GetYourGuide',
  'Aviasales',
  'Airalo',
  'EKTA',
  'GetRentacar',
  'AirHelp',
  'CruiseDirect',
  'Yesim',
  'Saily'
];

export function Footer({locale}: {locale: string}) {
  const l = locale === 'en' ? 'en' : 'ro';
  const label = (v: (typeof VERTICALS)[number]) =>
    l === 'en' ? v.label.en : v.label.ro;

  const booking = VERTICALS.filter((v) => BOOKING_SLUGS.includes(v.slug));
  const inspire = VERTICALS.filter((v) => !BOOKING_SLUGS.includes(v.slug));
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="site-footer-accent" aria-hidden="true" />

      <div className="site-footer-inner">
        {/* Brand */}
        <div className="footer-brand">
          <span className="brand-name">Plecări</span>
          <p className="footer-tagline">
            {l === 'en'
              ? 'Independent travel guides — flights, stays, insurance, eSIM and experiences, compared and explained.'
              : 'Ghiduri de călătorie independente — zboruri, cazări, asigurări, eSIM și experiențe, comparate și explicate pe înțeles.'}
          </p>
          <a href="mailto:contact@plecari.com" className="footer-contact-link">
            <span aria-hidden="true">✉</span> contact@plecari.com
          </a>
        </div>

        {/* Rezervă */}
        <div className="footer-col">
          <h3>{l === 'en' ? 'Book' : 'Rezervă'}</h3>
          <ul>
            {booking.map((v) => (
              <li key={v.slug}>
                <Link href={`/${v.slug}`} prefetch={false}>
                  {label(v)}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Inspirație */}
        <div className="footer-col">
          <h3>{l === 'en' ? 'Get inspired' : 'Inspirație'}</h3>
          <ul>
            {inspire.map((v) => (
              <li key={v.slug}>
                <Link href={`/${v.slug}`} prefetch={false}>
                  {label(v)}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Info / Legal */}
        <div className="footer-col">
          <h3>Info</h3>
          <ul>
            <li>
              <Link href="/despre" prefetch={false}>
                {l === 'en' ? 'About' : 'Despre'}
              </Link>
            </li>
            <li>
              <Link href="/legal/disclosure" prefetch={false}>
                {l === 'en' ? 'Affiliate links' : 'Afiliere'}
              </Link>
            </li>
            <li>
              <Link href="/legal/confidentialitate" prefetch={false}>
                {l === 'en' ? 'Privacy' : 'Confidențialitate'}
              </Link>
            </li>
            <li>
              <Link href="/legal/cookies" prefetch={false}>
                Cookies
              </Link>
            </li>
            <li>
              <Link href="/legal/termeni" prefetch={false}>
                {l === 'en' ? 'Terms' : 'Termeni'}
              </Link>
            </li>
          </ul>
        </div>
      </div>

      {/* Parteneri */}
      <div className="footer-partners">
        <div className="footer-partners-inner">
          <span className="footer-partners-label">
            {l === 'en' ? 'We work with' : 'Lucrăm cu'}
          </span>
          <ul className="footer-partners-list">
            {PARTNERS.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="site-footer-bottom">
        <div className="site-footer-bottom-inner">
          <p className="footer-copy">
            © {year} Plecări.com
          </p>
          <p className="footer-note">
            {l === 'en'
              ? 'Some links are affiliate links — you pay the same price.'
              : 'Unele linkuri sunt de afiliere — plătești același preț.'}{' '}
            <Link href="/legal/disclosure" prefetch={false}>
              {l === 'en' ? 'Details' : 'Detalii'}
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
