// src/components/SearchWidget.tsx
// Încarcă widget-urile partenerilor DOAR după consimțământ (cookies de la
// parteneri = non-esențiale, cer consent).
//
// Modificări față de versiunea anterioară:
// 1. `eager` — pentru widget-urile de deasupra foldului (hero), unde
//    IntersectionObserver-ul nu aducea niciun beneficiu, doar întârziere.
// 2. Schelet de încărcare — containerul gol de 200-434px arăta ca un bug
//    cât timp scriptul terților se încărca.
// 3. Fallback — dacă widget-ul nu apare în ~9s (blocat de ad-blocker, picat,
//    rate-limited), afișăm un buton în loc de o casetă goală.
// 4. Textele interfeței și URL-ul widget-ului se adaptează la limbă.
'use client';

import {useEffect, useRef, useState} from 'react';
import {useLocale} from 'next-intl';
import {useConsent} from '@/lib/consent';

type Props = {
  scriptSrc: string;
  minHeight?: number;
  title?: string;
  /** Widget deasupra foldului: injectează scriptul imediat, fără să aștepte scroll. */
  eager?: boolean;
  /** Unde trimitem userul dacă widget-ul nu se încarcă. */
  fallbackHref?: string;
};

/**
 * Widget-urile Travelpayouts au limba și moneda în query string.
 * Transformăm DOAR pe paginile EN, ca paginile RO să rămână bit-identice
 * cu ce era înainte (zero risc de regresie pe traficul principal).
 */
function localizeSrc(src: string, locale: string) {
  if (locale !== 'en') return src;
  return src
    .replace('locale=ro', 'locale=en')
    .replace('currency=ron', 'currency=eur')
    .replace('www.aviasales.ro%2Fsearch', 'www.aviasales.com%2Fsearch');
}

/** Scriptul terț injectează un custom element lângă el; ignorăm <script>. */
function hasRenderedWidget(el: HTMLElement | null) {
  if (!el) return false;
  return Array.from(el.children).some((c) => c.tagName !== 'SCRIPT');
}

export function SearchWidget({
  scriptSrc,
  minHeight = 320,
  title,
  eager = false,
  fallbackHref
}: Props) {
  const {consent, setConsent} = useConsent();
  const locale = useLocale();
  const en = locale === 'en';
  const ref = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [status, setStatus] = useState<'idle' | 'waiting' | 'ready' | 'failed'>(
    'idle'
  );

  const src = localizeSrc(scriptSrc, locale);

  useEffect(() => {
    if (consent !== 'all') return; // fără consimțământ complet, nu încărcăm
    const el = ref.current;
    if (!el || loaded) return;

    const inject = () => {
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.charset = 'utf-8';
      el.appendChild(s);
      setLoaded(true);
      setStatus('waiting');
    };

    if (eager) {
      inject();
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          inject();
          io.disconnect();
        }
      },
      {rootMargin: '200px'}
    );

    io.observe(el);
    return () => io.disconnect();
  }, [src, loaded, consent, eager]);

  // Urmărim dacă widget-ul chiar apare. Dacă nu, nu lăsăm o casetă goală.
  useEffect(() => {
    if (status !== 'waiting') return;
    const started = Date.now();
    const id = window.setInterval(() => {
      if (hasRenderedWidget(ref.current)) {
        setStatus('ready');
        window.clearInterval(id);
      } else if (Date.now() - started > 9000) {
        setStatus('failed');
        window.clearInterval(id);
      }
    }, 400);
    return () => window.clearInterval(id);
  }, [status]);

  return (
    <section className="search-widget" aria-label={title ?? (en ? 'Search' : 'Căutare')}>
      {title && <h2>{title}</h2>}

      {consent === 'all' ? (
        <div className="search-widget-slot" style={{minHeight}}>
          <div ref={ref} />

          {status === 'waiting' && (
            <div className="widget-skeleton" aria-hidden="true">
              <span className="widget-skeleton-row" />
              <span className="widget-skeleton-row" />
              <span className="widget-skeleton-btn" />
            </div>
          )}

          {status === 'failed' && (
            <div className="widget-fallback">
              <p>
                {en
                  ? "The search tool didn't load — an ad blocker or a slow connection can stop it."
                  : 'Motorul de căutare nu s-a încărcat — un ad-blocker sau o conexiune lentă îl pot bloca.'}
              </p>
              <a
                className="primary"
                href={fallbackHref ?? `/${locale}/zboruri`}
              >
                {en ? 'Browse our guides' : 'Vezi ghidurile noastre'}
              </a>
            </div>
          )}
        </div>
      ) : (
        <div className="widget-consent-gate" style={{minHeight}}>
          <p>
            {en
              ? 'This search tool uses cookies from our partners. Enable them to load it.'
              : 'Acest instrument de căutare folosește cookies de la partenerii noștri. Activează-le pentru a-l încărca.'}
          </p>
          <button type="button" className="primary" onClick={() => setConsent('all')}>
            {en ? 'Enable and load' : 'Activează și încarcă'}
          </button>
        </div>
      )}
    </section>
  );
}
