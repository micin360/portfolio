/**
 * Vygeneruje barevné role Material Design 3 (`--md-sys-color-*`) z oblíbených barev
 * majitele. Výstup: src/styles/m3-color.css (commitnutý do repa).
 *
 *   npm run tokens            # = node scripts/generate-m3-tokens.mjs
 *
 * Barvy majitele (BRAND níže) nejsou jen seed: core palety primary / secondary /
 * tertiary / neutral se staví přímo z nich (HCT, Material Color Utilities) a hlavní
 * role (surface, primary, on-surface, outline…) jsou na ně pevně přepsané. Kde by
 * přesná barva nesplnila kontrast WCAG AA vůči povrchům, na kterých se používá,
 * posune se jen tón (odstín a sytost zůstávají) na nejbližší vyhovující hodnotu –
 * skript takové odchylky vypíše. Kontrast hlídá i `npm run check:contrast` v CI.
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as mcu from '@material/material-color-utilities';
import { contrast } from './contrast.mjs';

const { argbFromHex, hexFromArgb, Hct, TonalPalette } = mcu;

export const BRAND = {
  dark: '#191d28', // nejtmavší – pozadí tmavého schématu, text světlého
  darkRaised: '#212837', // o stupeň světlejší – karty, lišty (surface-container)
  slate: '#69788c', // šedomodrá – secondary, outline, on-surface-variant
  white: '#ffffff',
  blue: '#009aff', // primary (barva ikony)
  pink: '#ff005b', // tertiary – střídmý akcent
};

const hct = (hex) => Hct.fromInt(argbFromHex(hex));
const fromHct = (h, tone) => hexFromArgb(Hct.from(h.hue, h.chroma, tone).toInt());
const palette = (hex) => TonalPalette.fromInt(argbFromHex(hex));
const t = (pal, tone) => hexFromArgb(pal.tone(tone));

const P = palette(BRAND.blue);
const S = palette(BRAND.slate);
const T = palette(BRAND.pink);
const N = palette(BRAND.darkRaised);
const NV = palette(BRAND.slate);
const E = TonalPalette.fromHueAndChroma(25, 84); // výchozí chybová paleta M3 (oddělená od akcentu)

const TEXT = 4.5; // běžný text
const UI = 3; // velký text, ovládací prvky, obrysy

const deviations = [];

/**
 * Vrátí `hex`, pokud splní kontrast `ratio` vůči všem `bgs`; jinak posouvá tón
 * (směrem od pozadí) po 0,1, dokud nevyhoví. Odchylku zapíše.
 */
function ensure(scheme, role, hex, bgs, ratio, why) {
  const ok = (c) => bgs.every((b) => contrast(c, b) >= ratio);
  if (ok(hex)) return hex;
  const h = hct(hex);
  const lighter = scheme === 'dark';
  for (let tone = h.tone; tone >= 0 && tone <= 100; tone += lighter ? 0.1 : -0.1) {
    const c = fromHct(h, tone);
    if (ok(c)) {
      const worst = Math.min(...bgs.map((b) => contrast(hex, b))).toFixed(2);
      deviations.push(`${scheme} ${role}: ${hex} → ${c} (${why}; původně ${worst}:1, potřeba ${ratio}:1)`);
      return c;
    }
  }
  throw new Error(`${scheme} ${role}: nelze dosáhnout kontrastu ${ratio}:1`);
}

function darkScheme() {
  const n = hct(BRAND.darkRaised);
  const surfaceTone = hct(BRAND.dark).tone;
  const containerTone = n.tone;
  // Nejvyšší kontejner: co nejsvětlejší (viditelná elevace), ale tak, aby na něm
  // primary #009aff i outline #69788c zůstaly přesné a čitelné.
  let highestTone = containerTone + 10;
  while (
    contrast(BRAND.blue, fromHct(n, highestTone)) < TEXT ||
    contrast(BRAND.slate, fromHct(n, highestTone)) < UI
  )
    highestTone -= 0.1;
  const step = (highestTone - containerTone) / 2;
  const s = {
    surface: BRAND.dark,
    background: BRAND.dark,
    surfaceDim: BRAND.dark,
    surfaceContainerLowest: fromHct(n, Math.max(0, surfaceTone - 3)),
    surfaceContainerLow: fromHct(n, (surfaceTone + containerTone) / 2),
    surfaceContainer: BRAND.darkRaised,
    surfaceContainerHigh: fromHct(n, containerTone + step),
    surfaceContainerHighest: fromHct(n, highestTone),
    surfaceBright: fromHct(n, highestTone + 5),
  };
  const surfaces = [s.surface, s.surfaceContainerLow, s.surfaceContainer, s.surfaceContainerHigh, s.surfaceContainerHighest];
  const why = 'text na povrchu';

  s.onSurface = BRAND.white;
  s.onBackground = BRAND.white;
  s.onSurfaceVariant = ensure('dark', 'on-surface-variant', BRAND.slate, surfaces, TEXT, why);
  s.outline = ensure('dark', 'outline', BRAND.slate, surfaces, UI, 'obrys ovládacího prvku');
  s.outlineVariant = t(NV, 30);
  s.surfaceVariant = t(NV, 30);

  s.primary = ensure('dark', 'primary', BRAND.blue, surfaces, TEXT, why);
  s.onPrimary = ensure('dark', 'on-primary', BRAND.dark, [s.primary], TEXT, 'text na primary');
  s.primaryContainer = t(P, 30);
  s.onPrimaryContainer = t(P, 90);
  s.inversePrimary = t(P, 40);

  s.secondary = t(S, 80);
  s.onSecondary = t(S, 20);
  s.secondaryContainer = t(S, 30);
  s.onSecondaryContainer = t(S, 90);

  s.tertiary = ensure('dark', 'tertiary', BRAND.pink, surfaces, TEXT, why);
  s.onTertiary = t(T, 10);
  s.tertiaryContainer = t(T, 30);
  s.onTertiaryContainer = t(T, 90);

  Object.assign(s, {
    error: t(E, 80), onError: t(E, 20), errorContainer: t(E, 30), onErrorContainer: t(E, 90),
    inverseSurface: t(N, 90), inverseOnSurface: BRAND.darkRaised,
  });
  return s;
}

function lightScheme() {
  // světlé povrchy: odstín šedomodré #69788c s nízkou sytostí (jemný nádech, ne lila)
  const sl = hct(BRAND.slate);
  const n = Hct.from(sl.hue, Math.min(sl.chroma, 6), 50);
  const s = {
    surface: BRAND.white,
    background: BRAND.white,
    surfaceBright: BRAND.white,
    surfaceContainerLowest: BRAND.white,
    surfaceContainerLow: fromHct(n, 97),
    surfaceContainer: fromHct(n, 95),
    surfaceContainerHigh: fromHct(n, 93),
    surfaceContainerHighest: fromHct(n, 91),
    surfaceDim: fromHct(n, 87),
  };
  const surfaces = [s.surface, s.surfaceContainerLow, s.surfaceContainer, s.surfaceContainerHigh, s.surfaceContainerHighest];
  const why = 'text na světlém povrchu';

  s.onSurface = BRAND.dark;
  s.onBackground = BRAND.dark;
  s.onSurfaceVariant = ensure('light', 'on-surface-variant', BRAND.slate, surfaces, TEXT, why);
  s.outline = ensure('light', 'outline', BRAND.slate, surfaces, UI, 'obrys ovládacího prvku');
  s.outlineVariant = t(NV, 80);
  s.surfaceVariant = t(NV, 90);

  s.primary = ensure('light', 'primary', BRAND.blue, surfaces, TEXT, why);
  s.onPrimary = BRAND.white;
  s.primaryContainer = t(P, 90);
  s.onPrimaryContainer = t(P, 30);
  s.inversePrimary = BRAND.blue;

  s.secondary = t(S, 40);
  s.onSecondary = BRAND.white;
  s.secondaryContainer = t(S, 90);
  s.onSecondaryContainer = t(S, 30);

  s.tertiary = ensure('light', 'tertiary', BRAND.pink, surfaces, TEXT, why);
  s.onTertiary = BRAND.white;
  s.tertiaryContainer = t(T, 90);
  s.onTertiaryContainer = t(T, 30);

  Object.assign(s, {
    error: t(E, 40), onError: BRAND.white, errorContainer: t(E, 90), onErrorContainer: t(E, 30),
    inverseSurface: BRAND.darkRaised, inverseOnSurface: fromHct(n, 95),
  });
  return s;
}

function finish(s) {
  Object.assign(s, {
    shadow: '#000000', scrim: '#000000', surfaceTint: s.primary,
    primaryFixed: t(P, 90), primaryFixedDim: t(P, 80), onPrimaryFixed: t(P, 10), onPrimaryFixedVariant: t(P, 30),
    secondaryFixed: t(S, 90), secondaryFixedDim: t(S, 80), onSecondaryFixed: t(S, 10), onSecondaryFixedVariant: t(S, 30),
    tertiaryFixed: t(T, 90), tertiaryFixedDim: t(T, 80), onTertiaryFixed: t(T, 10), onTertiaryFixedVariant: t(T, 30),
  });
  return s;
}

const roles = [
  'primary', 'onPrimary', 'primaryContainer', 'onPrimaryContainer', 'inversePrimary',
  'secondary', 'onSecondary', 'secondaryContainer', 'onSecondaryContainer',
  'tertiary', 'onTertiary', 'tertiaryContainer', 'onTertiaryContainer',
  'error', 'onError', 'errorContainer', 'onErrorContainer',
  'background', 'onBackground',
  'surface', 'onSurface', 'surfaceVariant', 'onSurfaceVariant',
  'surfaceDim', 'surfaceBright',
  'surfaceContainerLowest', 'surfaceContainerLow', 'surfaceContainer',
  'surfaceContainerHigh', 'surfaceContainerHighest',
  'outline', 'outlineVariant',
  'inverseSurface', 'inverseOnSurface',
  'shadow', 'scrim', 'surfaceTint',
  'primaryFixed', 'primaryFixedDim', 'onPrimaryFixed', 'onPrimaryFixedVariant',
  'secondaryFixed', 'secondaryFixedDim', 'onSecondaryFixed', 'onSecondaryFixedVariant',
  'tertiaryFixed', 'tertiaryFixedDim', 'onTertiaryFixed', 'onTertiaryFixedVariant',
];

const kebab = (s) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
const tokens = (s) =>
  roles
    .map((name) => {
      if (!s[name]) throw new Error(`chybí role ${name}`);
      return `  --md-sys-color-${kebab(name)}: ${s[name].toLowerCase()};`;
    })
    .join('\n');

const dark = tokens(finish(darkScheme()));
const light = tokens(finish(lightScheme()));

const css = `/* ==========================================================================
   Material Design 3 – barevné role (VYGENEROVÁNO, needitujte ručně)
   Zdroj: scripts/generate-m3-tokens.mjs · barvy majitele ${Object.values(BRAND).join(' ')}
   Knihovna: @material/material-color-utilities (HCT, tonální palety)
   Výchozí je TMAVÉ schéma. Světlé platí pro prefers-color-scheme: light
   (pokud uživatel ručně nezvolil tmavé) nebo pro html[data-theme='light'].
   ========================================================================== */

:root {
  /* Přesné barvy majitele pro grafiku bez textu (3D scéna, dekorace). Pro text
     a ovládací prvky používejte role --md-sys-color-*, ty hlídají kontrast. */
  --brand-color-blue: ${BRAND.blue};
  --brand-color-pink: ${BRAND.pink};
}

:root,
:root[data-theme='dark'] {
  color-scheme: dark;
${dark}
}

@media (prefers-color-scheme: light) {
  :root:not([data-theme='dark']) {
    color-scheme: light;
${light.replace(/^ {2}/gm, '    ')}
  }
}

:root[data-theme='light'] {
  color-scheme: light;
${light}
}
`;

const out = fileURLToPath(new URL('../src/styles/m3-color.css', import.meta.url));
writeFileSync(out, css);
console.log(`Zapsáno: ${out}`);
console.log(deviations.length ? `Odchylky od barev majitele:\n  ${deviations.join('\n  ')}` : 'Bez odchylek.');
