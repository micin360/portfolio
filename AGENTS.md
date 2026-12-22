# Pokyny pro agenty

Statický web (Astro), base `/portfolio`, čeština + angličtina. Podrobnosti v `README.md`.

## Pravidla pro vzhled a ovládání (hlídá CI)

- `:hover` jen uvnitř `@media (hover: hover)`; zvýraznění fokusu přes `:focus-visible`, ne `:focus`.
- Žádné `env(safe-area-inset-*)` (Chrome na Androidu v prvním snímku vrací nenulový inset).
- Nic neskrývat do doběhnutí skriptu; co závisí na JS, řídit přes třídu `html.js`.
- Výjimka jen s důvodem: `/* check:ui allow <hover|focus|safe-area>: důvod */`.
- Nový ovladač → řádek v `CONTROLS` v `tests/ui.spec.ts`.

Před PR: `npm run check` a `npm run build && npm run test:ui`. Víc v README,
sekce „Pravidla pro vzhled a ovládání“.

## GitHub API a čekání na CI

Všechny projekty majitele sdílejí jeden účet GitHubu s limitem 5000 dotazů za hodinu.

- Nepoužívejte `gh run watch` ani smyčky, které se ptají častěji než jednou za 45 sekund.
- Čekejte přes `sleep` a jednotlivé dotazy `gh run view <id> --json status,conclusion`:
  první až po době, kdy běh obvykle končí (job e2e ~3–4 min), další po 45–60 sekundách.
- Výpisy (`gh run view --log`) stahujte jednou, až po skončení běhu.
- Chyba `403 API rate limit exceeded` není výsledek běhu: počkejte na obnovu limitu
  a nezkoušejte to opakovaně.

## Pull requesty

PR otevírejte až s hotovou a ověřenou prací; slučuje majitel.
