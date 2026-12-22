/**
 * Základní údaje o webu a kontakty. Upravte zde.
 * E-mail je zatím zástupný – nechte `null`, dokud nechcete adresu zveřejnit.
 */
export const site = {
  nickname: 'micin360',
  /** Např. 'jmeno@example.com'. `null` = zobrazí se zástupný text. */
  email: null as string | null,
  github: 'https://github.com/micin360',
  repo: 'https://github.com/micin360/portfolio',
  /** Další sítě – přidejte/odeberte podle potřeby. Prázdné `url` se nezobrazí. */
  socials: [
    { label: 'ArtStation', url: '' },
    { label: 'YouTube', url: '' },
    { label: 'SoundCloud', url: '' },
  ] as { label: string; url: string }[],
};
