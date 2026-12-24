// src/components/AnalyticsGate.tsx
// Încarcă Google Analytics DOAR după consimțământ explicit ('all').
// Trebuie montat ÎN INTERIORUL <ConsentProvider>, altfel useConsent()
// nu vede contextul și nu s-ar încărca niciodată.
'use client';

import { GoogleAnalytics } from '@next/third-parties/google';
import { useConsent } from '@/lib/consent';

export function AnalyticsGate({ gaId }: { gaId: string }) {
  const { consent } = useConsent();

  // consent === null  -> vizitatorul nu a ales încă: nu încărcăm nimic
  // consent === 'essential' -> a refuzat: nu încărcăm nimic
  if (consent !== 'all') return null;

  return <GoogleAnalytics gaId={gaId} />;
}
