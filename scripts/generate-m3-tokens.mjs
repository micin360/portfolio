/**
 * Vygeneruje barevné role Material Design 3 (`--md-sys-color-*`) ze seed barvy
 * pomocí oficiální knihovny Material Color Utilities (stejný algoritmus jako
 * Material Theme Builder). Výstup: src/styles/m3-color.css (commitnutý do repa).
 *
 *   npm run tokens            # = node scripts/generate-m3-tokens.mjs
 *
 * Seed a varianta schématu jsou níže. Po změně skript spusťte znovu.
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as mcu from '@material/material-color-utilities';

const SEED = '#7cf5c8'; // mátový akcent původního vzhledu
const VARIANT = 'SchemeTonalSpot'; // výchozí varianta Material Theme Builderu / dynamických barev
const CONTRAST = 0; // standardní kontrast

const { argbFromHex, hexFromArgb, Hct, MaterialDynamicColors } = mcu;
const Scheme = mcu[VARIANT];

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

// Knihovna má role buď jako statické vlastnosti (0.3.x), nebo jako metody instance (0.4+).
const mdc = typeof MaterialDynamicColors.primary === 'object' ? MaterialDynamicColors : new MaterialDynamicColors();
const getRole = (name) => (typeof mdc[name] === 'function' ? mdc[name]() : mdc[name]);

const kebab = (s) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

function tokens(isDark) {
  const scheme = new Scheme(Hct.fromInt(argbFromHex(SEED)), isDark, CONTRAST);
  return roles
    .map((name) => `  --md-sys-color-${kebab(name)}: ${hexFromArgb(getRole(name).getArgb(scheme))};`)
    .join('\n');
}

const dark = tokens(true);
const light = tokens(false);

const css = `/* ==========================================================================
   Material Design 3 – barevné role (VYGENEROVÁNO, needitujte ručně)
   Zdroj: scripts/generate-m3-tokens.mjs · seed ${SEED} · ${VARIANT} · kontrast ${CONTRAST}
   Knihovna: @material/material-color-utilities
   Výchozí je TMAVÉ schéma. Světlé platí pro prefers-color-scheme: light
   (pokud uživatel ručně nezvolil tmavé) nebo pro html[data-theme='light'].
   ========================================================================== */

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
