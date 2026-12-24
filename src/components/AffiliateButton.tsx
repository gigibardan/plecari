// src/components/AffiliateButton.tsx
// Buton de afiliere: link simplu (nu setează cookies până la click),
// rel="sponsored nofollow" pentru corectitudine SEO, se deschide în tab nou.
type Props = {
  href: string;
  children: React.ReactNode;
  /**
   * `ghost` = varianta conturată, pentru îndemnurile secundare.
   * Când o pagină are 2-3 butoane, doar primul rămâne plin; altfel se
   * concurează între ele și niciunul nu mai conduce ochiul nicăieri.
   */
  variant?: 'solid' | 'ghost';
};

export function AffiliateButton({href, children, variant = 'solid'}: Props) {
  return (
    <a
      className={
        variant === 'ghost'
          ? 'affiliate-button affiliate-button--ghost'
          : 'affiliate-button'
      }
      href={href}
      target="_blank"
      rel="sponsored nofollow noopener"
    >
      {children}
      <span className="affiliate-button-arrow" aria-hidden="true">
        →
      </span>
    </a>
  );
}
