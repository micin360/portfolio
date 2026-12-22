/**
 * check:contrast – kontrast WCAG AA barevných rolí v src/styles/m3-color.css
 * (tmavé i světlé schéma). Spouští se v `npm run check`, tedy v CI u každého PR.
 *
 *   npm run check:contrast
 *
 * Běžný text 4.5:1, obrysy ovládacích prvků 3:1. Dvojice odpovídají tomu, jak
 * role používají komponenty (text v primary/tertiary na povrchu, on-X na X…).
 * Při selhání upravte barvy ve scripts/generate-m3-tokens.mjs a spusťte `npm run tokens`.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { contrast } from './contrast.mjs';

const css = readFileSync(fileURLToPath(new URL('../src/styles/m3-color.css', import.meta.url)), 'utf8');

function block(selector) {
  const start = css.indexOf(selector);
  if (start < 0) throw new Error(`v m3-color.css chybí ${selector}`);
  const body = css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start));
  return Object.fromEntries([...body.matchAll(/--md-sys-color-([a-z-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));
}

const schemes = {
  tmavé: block(":root[data-theme='dark']"),
  světlé: block(":root[data-theme='light']"),
  'světlé (prefers-color-scheme)': block(":root:not([data-theme='dark'])"),
};

const SURFACES = ['surface', 'surface-container-low', 'surface-container', 'surface-container-high', 'surface-container-highest'];
const TEXT = 4.5;
const UI = 3;
const pairs = [
  ...['on-surface', 'on-surface-variant', 'primary', 'secondary', 'tertiary'].flatMap((fg) => SURFACES.map((bg) => [fg, bg, TEXT])),
  ...SURFACES.map((bg) => ['outline', bg, UI]),
  ['on-background', 'background', TEXT],
  ['on-primary', 'primary', TEXT],
  ['on-primary-container', 'primary-container', TEXT],
  ['on-secondary', 'secondary', TEXT],
  ['on-secondary-container', 'secondary-container', TEXT],
  ['secondary', 'secondary-container', UI], // aktivní položka navigace
  ['on-tertiary', 'tertiary', TEXT],
  ['on-tertiary-container', 'tertiary-container', TEXT],
  ['on-error', 'error', TEXT],
  ['on-error-container', 'error-container', TEXT],
  ['inverse-on-surface', 'inverse-surface', TEXT],
  ['inverse-primary', 'inverse-surface', TEXT],
];

let failed = 0;
for (const [name, roles] of Object.entries(schemes)) {
  for (const [fg, bg, min] of pairs) {
    if (!roles[fg] || !roles[bg]) {
      console.error(`✗ ${name}: chybí role ${roles[fg] ? bg : fg}`);
      failed++;
      continue;
    }
    const c = contrast(roles[fg], roles[bg]);
    if (c < min) {
      console.error(`✗ ${name}: ${fg} ${roles[fg]} na ${bg} ${roles[bg]} = ${c.toFixed(2)}:1 (potřeba ${min}:1)`);
      failed++;
    }
  }
}
const l1 = JSON.stringify(schemes['světlé']);
if (l1 !== JSON.stringify(schemes['světlé (prefers-color-scheme)'])) {
  console.error('✗ světlé schéma v @media a v [data-theme=light] se liší');
  failed++;
}
if (failed) {
  console.error(`\ncheck:contrast: ${failed} problémů`);
  process.exit(1);
}
console.log(`check:contrast: OK (${pairs.length} dvojic × ${Object.keys(schemes).length} schémata)`);
