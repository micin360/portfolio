# portfolio

Osobní portfolio **Martina Luskače** (designér & marketingový specialista) – statický web postavený na [Astro](https://astro.build),
s 3D prvky (three.js, `<model-viewer>`), dvěma jazyky (čeština / angličtina)
a editací obsahu přes [Pages CMS](https://pagescms.org).

Adresa po nasazení: **https://micin360.github.io/portfolio/** (anglicky `/portfolio/en/`).

## Rychlý start

Potřebujete [Node.js](https://nodejs.org) 22.23 nebo novější (doporučeno 24 LTS).

```sh
npm install        # jednorázově nainstaluje závislosti
npm run dev        # vývojový server → http://localhost:4321/portfolio/
npm run build      # sestaví web do složky dist/
npm run preview    # spustí sestavený web → http://localhost:4321/portfolio/
```

> Web běží pod cestou `/portfolio/` (stejně jako na GitHub Pages), takže
> `http://localhost:4321/` samo o sobě vrátí 404 – otevřete `/portfolio/`.

## Struktura

```
.pages.yml                     konfigurace Pages CMS
astro.config.mjs               base `/portfolio`, i18n (cs výchozí, en)
public/
  images/                      obrázky (náhledy, galerie, fotka)
  models/                      3D modely .glb (+ LICENSE.md s licencemi)
scripts/generate-sample-model.mjs   generátor ukázkového .glb (CC0)
src/
  content/
    projects/cs/<slug>.md      projekty česky
    projects/en/<slug>.md      projekty anglicky (STEJNÝ slug!)
    about/cs.md, about/en.md   stránka „O mně“
    site/contact.yml           sítě a profily na stránce Kontakt
  content.config.ts            schéma obsahu (povinná a volitelná pole)
  i18n/ui.ts                   slovník textů rozhraní (cs + en)
  i18n/utils.ts                pomocné funkce pro odkazy a jazyky
  site.config.ts               jméno, e-mail, GitHub
  styles/m3-color.css          barevné role Material Design 3 (vygenerované, needitovat)
  styles/m3-tokens.css         typografie, tvar, elevace, stavy, pohyb (tokeny M3) + písmo
  styles/global.css            rozložení a sdílené komponenty (tlačítka, chipy, karty, seznamy)
  assets/fonts/                Roboto Flex (woff2, OFL) – hostované lokálně
  components/HeroScene.astro   3D scéna na úvodu (logika v scripts/hero-scene.ts)
  components/ModelViewer.astro prohlížeč 3D modelu na detailu projektu
  components/SectionRail.astro boční navigace – časová osa sekcí úvodní stránky
  components/sections/         sekce úvodní stránky (Projekty, O mně, Kontakt)
  components/pages/            úvodní stránka, detail projektu, přesměrování starých adres
  components/T.astro           text v obou jazycích (viz „Jazyky“ níže)
  scripts/i18n.ts              přepnutí jazyka na místě
  pages/                       routy: / a /en/…
```

### Struktura webu a jazyky

Úvodní stránka je jedna dlouhá stránka se sekcemi `#uvod`, `#projekty`, `#o-mne`, `#kontakt`;
na boku je navigace ve tvaru časové osy (vyplňuje se podle odscrollování, bod aktuální sekce je
zvýrazněný). Detail projektu má vlastní stránku (`/projects/<slug>/`). Staré adresy
`/projects/`, `/about/`, `/contact/` (i `/en/…`) přesměrují na kotvy.

Každá stránka nese češtinu i angličtinu a přepínač CZ/EN přepne jazyk na místě (bez načtení
stránky). Texty jsou dvojice `<span data-l="cs">…</span><span data-l="en">…</span>`
(komponenta `T`), neaktivní jazyk skryje CSS podle `html[lang]`. Atributy (aria-label, alt,
href…) mají varianty `data-cs-*` / `data-en-*` (`biAttrs` v `src/i18n/bi.ts`). Jazyk: uložená
volba → jinak podle adresy (`/en/…` = angličtina) → čeština; nastaví ho inline skript v `<head>`
ještě před vykreslením. Bez JavaScriptu je přepínač odkaz na druhou jazykovou adresu.

Vzhled je podle [Material Design 3](https://m3.material.io). Barvy vycházejí z šesti barev
majitele (`BRAND` ve `scripts/generate-m3-tokens.mjs`: `#191D28`, `#212837`, `#69788C`,
`#FFFFFF`, `#009AFF`, `#FF005B`); skript `npm run tokens` z nich staví role M3 do
`src/styles/m3-color.css`. Kde by přesná barva nesplnila kontrast WCAG AA, posune jen její tón
a odchylku vypíše. Kontrast rolí hlídá `npm run check:contrast` (součást `npm run check` a CI).
Výchozí je tmavé schéma, světlé se použije podle nastavení systému nebo přepínačem v liště.
Texty rozhraní (menu, tlačítka…) jsou v `src/i18n/ui.ts`.
Jméno, e-mail a GitHub v `src/site.config.ts`. Sítě a profily (YouTube, Instagram…) v
`src/content/site/contact.yml` – seznam `label` + `url`, jde upravit i v Pages CMS („Kontakt – sítě“).

## Přidání projektu ručně (Markdown)

1. Vymyslete **slug** – krátký název souboru malými písmeny bez diakritiky, např. `muj-projekt`.
   Slug je zároveň adresa: `/portfolio/projects/muj-projekt/`.
2. Vytvořte `src/content/projects/cs/muj-projekt.md` a `src/content/projects/en/muj-projekt.md`
   (**stejný název souboru v obou složkách** – podle něj přepínač jazyka najde druhou verzi).
3. Obrázky dejte do `public/images/…`, model do `public/models/…`.
4. Vyplňte frontmatter:

```md
---
title: Můj projekt
description: Jedna až dvě věty na kartu projektu.
order: 30                     # pořadí ve výpisu (menší = dřív; volitelné)
date: 2026-12-01              # volitelné – bez data se nezobrazí
types: [blender]              # unreal | blender | tools (alespoň jeden)
disciplines: [procedural]     # volitelné, 1–2 z: procedural | simulation | shading |
                              #   characters | environments | product | modelling | sculpting
tools: [Blender, Rust]        # použité nástroje (volitelné)
tags: []                      # volitelné
thumbnail: /images/projects/muj-projekt.webp           # velký obrázek (detail, max ~1920 px)
thumbnailSmall: /images/projects/muj-projekt-thumb.webp # volitelné – menší verze pro kartu (~800 px)
thumbnailAlt: Popis náhledu pro čtečky obrazovky
gallery:                      # volitelné
  - src: /images/projects/muj-projekt-1.webp
    thumb: /images/projects/muj-projekt-1-thumb.webp     # volitelné – menší náhled v mřížce
    alt: Popis obrázku
model: /models/muj-projekt.glb        # volitelné – zobrazí 3D prohlížeč
modelAlt: Popis modelu
videos:                       # volitelné – YouTube nebo Vimeo, i víc videí
  - url: https://youtu.be/XXXXXXXXXXX
    label: Animace            # volitelný popisek
  - url: https://youtube.com/shorts/XXXXXXXXXXX   # Shorts se zobrazí na výšku
links:                        # volitelné
  - label: GitHub
    url: https://github.com/…
featured: true                # zobrazit mezi 3 vybranými na úvodu
draft: false                  # true = projekt se nezveřejní
---

Tady je delší popis projektu v Markdownu.
```

Cesty k souborům pište **od kořene `public/` bez `/portfolio`** (např. `/images/x.png`) –
prefix se doplní automaticky. Pokud něco chybí nebo má špatný formát, `npm run build`
skončí srozumitelnou chybou.

## Přidání projektu přes Pages CMS

1. Otevřete **https://app.pagescms.org**, přihlaste se přes GitHub a povolte přístup
   k repozitáři `micin360/portfolio`.
2. Vlevo uvidíte sekce **Projekty (čeština)**, **Projekty (angličtina)**, **O mně**
   a knihovny médií **Obrázky** a **3D modely**.
3. V **Projekty (čeština)** klikněte na *Add an entry*, vyplňte formulář. Pole pro název
   souboru nastavte na slug (např. `muj-projekt.md`).
4. Totéž v **Projekty (angličtina)** – **se stejným názvem souboru**.
5. Obrázky a `.glb` modely nahrajete přímo z formuláře (uloží se do `public/images`,
   resp. `public/models`).
6. Uložení = commit do repozitáře. Po commitu do `main` se web sám znovu nasadí (asi 1–2 minuty).

> Pages CMS ve výchozím nastavení ukládá rovnou do větve `main`. Pokud chcete změny
> nejdřív kontrolovat, v aplikaci si můžete vybrat jinou větev.

## Přidání 3D modelu

1. V Blenderu: **File → Export → glTF 2.0**, formát **glTF Binary (.glb)**.
   - Zapněte *Apply Modifiers*, u textur ideálně *Compression* (Draco) nebo zmenšete textury
     na 1024–2048 px.
   - Zkontrolujte měřítko a že model stojí na počátku souřadnic.
2. **Doporučená velikost: do ~10 MB** (ideálně 1–5 MB) – model se stahuje návštěvníkovi.
   Pages CMS má v konfiguraci limit nahrání 50 MB.
3. Limity GitHubu: **max. 100 MB na soubor** (nad 50 MB varování), publikovaný web
   na GitHub Pages **max. 1 GB**. Velké modely proto zmenšujte.
4. Soubor dejte do `public/models/` (nebo nahrajte přes Pages CMS) a v projektu vyplňte
   `model: /models/nazev.glb`. Náhled (`thumbnail`) slouží zároveň jako poster, než se model načte.
5. Licenci cizích modelů zapište do `public/models/LICENSE.md`.

Ukázkový model `public/models/sample-crystal.glb` je vygenerovaný skriptem
`scripts/generate-sample-model.mjs` a je volné dílo (CC0 1.0).

## 3D scéna na úvodní stránce

Scéna je samostatný modul `src/scripts/hero-scene.ts` (funkce `mount()` vracející
`start/stop/dispose`). Obal `src/components/HeroScene.astro` ji načte líně až u viewportu,
pozastaví ji mimo obrazovku a na skryté záložce, při `prefers-reduced-motion` vykreslí jen
statický snímek a bez WebGL nechá statický SVG obrázek. Pro jinou scénu stačí přepsat `mount()`.

## Pravidla pro vzhled a ovládání

Tři chyby se dřív dostaly až na telefon (Chrome na Androidu). Hlídají je automatické kontroly,
takže PR, který je vrátí, neprojde CI.

1. **`:hover` jen uvnitř `@media (hover: hover) { … }`.** Na dotyku Chrome po klepnutí nechá
   `:hover` „viset“ a prvek zůstane zvýrazněný. Zvýraznění fokusu jen přes `:focus-visible`
   (ne `:focus`) – jinak taky zůstane po klepnutí/kliknutí. `:focus-within` a reset
   `outline: none` jsou v pořádku.
2. **Žádné `env(safe-area-inset-*)`.** Web nemá `viewport-fit=cover`, takže by inset měl být 0,
   ale Chrome na Androidu ho v prvním snímku krátce vrací nenulový → pevná lišta poskočí.
3. **Nic neskrývat do doběhnutí skriptu** (`hidden`, `display: none`, které skript zruší).
   Prvek se pak ukáže pozdě a stránka poskočí. Co závisí na JavaScriptu, řiďte třídou
   `html.js` (nastavuje ji inline skript v `<head>` ještě před vykreslením).

### Jak kontroly spustit

```sh
npm run check:ui              # jen statická kontrola CSS (pár sekund)
npm run check                 # check:ui + astro check – totéž běží v CI
npm run build && npm run test:ui   # testy v prohlížeči (Playwright, ~2–3 min)
```

- `check:ui` (`scripts/check-ui.mjs`) projde CSS v `src/` (i `<style>` v `.astro`) přes PostCSS
  a vypíše soubor, řádek, co je špatně a jak to opravit.
- `test:ui` (`tests/ui.spec.ts`) spustí `astro preview` a v Chromiu jako telefon s Androidem
  (dotyk, vysoké DPR) a jako desktop ověří: horní lišta a boční osa se nehnou při nenulovém
  safe-area insetu a nepřekrývají obsah, rozvržení je stejné před i po doběhnutí skriptů,
  při načtení (zpomalená síť i CPU) je posun rozvržení 0, po klepnutí nezůstane zvýraznění,
  myš hover ukáže a po odjetí schová, fokus z klávesnice má viditelný obrys. Dál boční osu
  (aktivní bod, průběh, skok na sekci), přepnutí jazyka na místě (texty, `lang`, title,
  adresa přes replaceState, pozice, volba po reloadu, odkaz bez JS), detail projektu, filtr
  po návratu, přesměrování starých adres a interní odkazy (200, kotvy existují).
  Lokálně používá nainstalovaný Google Chrome (`channel: 'chrome'`); bez něj spusťte jednou
  `npx playwright install chromium` a v `playwright.config.ts` dočasně `channel` vynechte.
- V CI běží obojí u každého PR: `npm run check` v jobu **build**, testy v jobu **e2e**.

### Výjimka

Když je porušení pravidla opravdu potřeba, dejte do pravidla (nebo na řádek těsně před něj)
komentář s důvodem – bez důvodu výjimka neplatí:

```css
.skip-link:focus {
  /* check:ui allow focus: odkaz se musí ukázat při jakémkoli fokusu */
  top: 8px;
}
/* check:ui allow safe-area: důvod */
```

Druhy výjimek: `hover`, `focus`, `safe-area`.

### Nový ovladač v testu

Nový klikací prvek (tlačítko, přepínač, chip…) přidejte jedním řádkem do pole `CONTROLS`
na začátku `tests/ui.spec.ts`: `name`, stránka (`path`), selektor cíle (`target`), kde je
stavová vrstva (`layer` – selektor uvnitř cíle nebo `null` = cíl sám, pseudo-element
`::before`/`::after`) a případně `focus`/`ring`, pokud fokus nebo obrys dostává vnořený prvek.
Testy na klepnutí, hover i fokus se pro něj vytvoří samy.

### Co se automaticky ověřit nedá

Skutečné chování Chrome na Androidu v jednom snímku (prohlížeč v CI jen emuluje dotyk
a inset, nevykresluje jako telefon) a Safari na iOS. Po změně lišt nebo navigace je
dobré to ještě zkusit na telefonu.

## Nasazení na GitHub Pages (jednorázové nastavení)

1. Repozitář → **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. Hotovo – workflow `.github/workflows/deploy.yml` sestaví a nasadí web po každém pushi do `main`
   (nebo ručně v záložce **Actions → Deploy to GitHub Pages → Run workflow**).

Workflow `.github/workflows/ci.yml` jen ověřuje, že se web u pull requestu sestaví.
