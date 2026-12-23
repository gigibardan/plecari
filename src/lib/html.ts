// src/lib/html.ts
// Utilitare pentru HTML-ul compilat de Velite din markdown.

/**
 * Înfășoară fiecare <table> într-un <div class="table-scroll">.
 *
 * De ce: tabelele din corpul articolelor nu aveau niciun container, așa că pe
 * mobil împingeau ÎNTREAGA pagină lateral — 612px lățime reală la un ecran de
 * 375px. Afectează 346 din 366 de articole. Componenta CompareTable rezolva
 * deja corect problema prin .compare-table-wrap; aici aplicăm același tipar
 * tabelelor venite din markdown.
 *
 * Markdown nu poate produce tabele imbricate, deci potrivirea non-greedy
 * <table>...</table> este sigură. Un tabel deja înfășurat e sărit.
 */
export function wrapTables(html: string): string {
  if (!html.includes('<table')) return html;
  return html.replace(
    /<table\b[\s\S]*?<\/table>/gi,
    (match, offset: number, full: string) => {
      const before = full.slice(Math.max(0, offset - 120), offset);
      if (before.includes('table-scroll')) return match;
      return `<div class="table-scroll">${match}</div>`;
    }
  );
}
