/**
 * Základní údaje o webu a kontakty. Upravte zde.
 */
export const site = {
  /** Jméno v hlavičce, patičce a titulcích. */
  name: 'Martin Luskač',
  /** `null` = místo adresy se zobrazí zástupný text. */
  email: 'm.luskac.95@gmail.com' as string | null,
  github: 'https://github.com/micin360',
  repo: 'https://github.com/micin360/portfolio',
  /** Další sítě – přidejte/odeberte podle potřeby. Prázdné `url` se nezobrazí. */
  socials: [
    { label: 'ArtStation', url: '' },
    { label: 'YouTube', url: '' },
    { label: 'SoundCloud', url: '' },
  ] as { label: string; url: string }[],
};
