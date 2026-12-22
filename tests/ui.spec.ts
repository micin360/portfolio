/**
 * Pojistky proti chybám, které se dřív dostaly až na telefon majitele:
 *   1. lišty a safe-area inset (PR #10)
 *   2. posun rozvržení: prvky skryté do doběhnutí skriptu a přechod mezi stránkami (PR #9)
 *   3. zvýraznění, které po klepnutí „visí“; hover myší a fokus z klávesnice (PR #11)
 *
 * Nový ovladač = nový řádek v CONTROLS níže.
 */
import { test, expect, type Page, type CDPSession } from '@playwright/test';

/* ------------------------------------------------------------------ */
/* Ovladače (jediné místo, kde se přidávají)                           */
/* ------------------------------------------------------------------ */

interface Control {
  name: string;
  /** stránka relativně k /portfolio/ */
  path: string;
  /** prvek, na který se klepe / najíždí myší (první shoda) */
  target: string;
  /**
   * kde je stavová vrstva (state layer): selektor UVNITŘ cíle, nebo null = cíl sám;
   * zvlášť pro telefon a desktop, pokud se liší
   */
  layer: { mobile: string | null; desktop: string | null; pseudo: '::before' | '::after' };
  /** co dostane fokus z klávesnice (uvnitř cíle; null = cíl sám) */
  focus?: string | null;
  /** na kterém prvku musí být vidět obrys fokusu (uvnitř cíle; null = cíl sám) */
  ring?: string | null;
}

const CONTROLS: Control[] = [
  { name: 'přepínač motivu', path: '', target: '[data-theme-toggle]', layer: { mobile: null, desktop: null, pseudo: '::before' } },
  { name: 'přepínač jazyka', path: '', target: '[data-lang-switch]', layer: { mobile: '.handle', desktop: '.handle', pseudo: '::before' }, ring: '.track' },
  { name: 'filter chip', path: 'projects/', target: '[data-filter]:not([aria-pressed="true"]):not(:disabled)', layer: { mobile: null, desktop: null, pseudo: '::before' } },
  { name: 'položka navigace', path: '', target: '.nav a:not(.active)', layer: { mobile: '.indicator', desktop: null, pseudo: '::before' } },
  { name: 'tlačítko', path: '', target: '.md-button--filled', layer: { mobile: null, desktop: null, pseudo: '::before' } },
  { name: 'karta projektu', path: '', target: '.project-card', layer: { mobile: null, desktop: null, pseudo: '::after' }, focus: '.title a' },
];

const PAGES = ['', 'projects/', 'about/', 'contact/'];
const LANGS = ['', 'en/'];
const SCHEMES = ['dark', 'light'] as const;

/* ------------------------------------------------------------------ */
/* Pomocné funkce                                                      */
/* ------------------------------------------------------------------ */

const isMobile = (name: string) => name === 'android';

/** Telefon: média jako na skutečném dotykovém zařízení (hover: none, pointer: coarse). */
async function touchMedia(cdp: CDPSession, scheme: 'dark' | 'light') {
  await cdp.send('Emulation.setEmulatedMedia', {
    features: [
      { name: 'prefers-color-scheme', value: scheme },
      { name: 'hover', value: 'none' },
      { name: 'any-hover', value: 'none' },
      { name: 'pointer', value: 'coarse' },
      { name: 'any-pointer', value: 'coarse' },
    ],
  });
}

/** Průhlednost stavové vrstvy ovladače (vypočtený styl pseudo-elementu). */
async function layerOpacity(page: Page, c: Control, mobile: boolean): Promise<number> {
  const within = mobile ? c.layer.mobile : c.layer.desktop;
  const value = await page.evaluate(
    ({ target, within, pseudo }) => {
      const t = document.querySelector(target);
      const el = within ? t?.querySelector(within) : t;
      if (!el) return 'missing';
      return getComputedStyle(el, pseudo).opacity;
    },
    { target: c.target, within, pseudo: c.layer.pseudo },
  );
  expect(value, `${c.name}: prvek se stavovou vrstvou nenalezen`).not.toBe('missing');
  return Number(value);
}

/** Počká, až doběhnou CSS přechody (stavové vrstvy), max. 3 s. */
async function settle(page: Page) {
  await page.evaluate(
    () =>
      Promise.race([
        Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {}))),
        new Promise((r) => setTimeout(r, 3000)),
      ]),
  );
  await page.waitForTimeout(50);
}

/** Klepnutí bez odchodu ze stránky (odkazy by jinak navigovaly). */
async function stayOnPage(page: Page) {
  await page.evaluate(() => document.addEventListener('click', (e) => e.preventDefault(), true));
}

async function navBox(page: Page) {
  return page.evaluate(() => {
    const r = (el: Element | null) => {
      if (!el) return null;
      const b = el.getBoundingClientRect();
      return [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)];
    };
    return {
      nav: r(document.querySelector('.nav')),
      items: [...document.querySelectorAll('.nav a')].map((a) => r(a.querySelector('.indicator'))),
      topBar: r(document.querySelector('.top-app-bar')),
      bodyPaddingBottom: getComputedStyle(document.body).paddingBottom,
    };
  });
}

/* ------------------------------------------------------------------ */
/* 1. Lišty a safe-area inset (telefon)                                */
/* ------------------------------------------------------------------ */

test.describe('lišty nezávisí na safe-area insetu', () => {
  test.beforeEach(({}, info) => test.skip(!isMobile(info.project.name), 'jen telefon'));

  for (const lang of LANGS) {
    for (const p of PAGES) {
      test(`/${lang}${p}`, async ({ page }) => {
        await page.goto(lang + p);
        const cdp = await page.context().newCDPSession(page);
        const before = await navBox(page);
        expect(before.nav, 'spodní navigace chybí').not.toBeNull();

        // Chrome na Androidu v prvním snímku stránky krátce vrací nenulový inset (PR #10)
        await cdp.send('Emulation.setSafeAreaInsetsOverride', {
          insets: { top: 24, bottom: 34, left: 0, right: 0 },
        });
        await page.waitForTimeout(150);
        const withInset = await navBox(page);
        await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: {} });

        expect(withInset, 'lišta/navigace se změnila s nenulovým safe-area insetem').toEqual(before);
      });
    }
  }
});

/* ------------------------------------------------------------------ */
/* 2. Posun rozvržení při přechodu spodní navigací (telefon)           */
/* ------------------------------------------------------------------ */

test.describe('posun rozvržení', () => {
  test.beforeEach(({}, info) => test.skip(!isMobile(info.project.name), 'jen telefon'));

  for (const lang of LANGS) {
    test(`přechody spodní navigací /${lang}`, async ({ page }) => {
      test.setTimeout(90_000);
      await page.addInitScript(() => {
        (window as any).__shifts = [];
        new PerformanceObserver((list) => {
          for (const e of list.getEntries() as any[]) {
            (window as any).__shifts.push({
              value: e.value,
              sources: (e.sources ?? []).map((s: any) => (s.node?.className || s.node?.nodeName || '?') + ''),
            });
          }
        }).observe({ type: 'layout-shift', buffered: true });
      });
      const cdp = await page.context().newCDPSession(page);
      // Headless Chrome bez obrazovky vynechává snímky a posun mezi nimi pak nenahlásí.
      // Screencast ho nutí vykreslit každý snímek jako skutečný displej.
      cdp.on('Page.screencastFrame', (f) => {
        cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
      });
      await cdp.send('Page.enable');
      await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 10, maxWidth: 200, maxHeight: 400, everyNthFrame: 1 });
      await page.goto(lang);
      await page.waitForLoadState('load');
      // zpomalení až po prvním načtení (písmo a skripty jsou pak v mezipaměti jako u návštěvníka)
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      await cdp.send('Network.enable');
      await cdp.send('Network.emulateNetworkConditions', {
        offline: false, latency: 150, downloadThroughput: 200_000, uploadThroughput: 90_000,
      });

      const order = [1, 2, 3, 0]; // Projekty, O mně, Kontakt, Úvod
      for (const i of order) {
        const item = page.locator('.nav a').nth(i);
        const href = (await item.getAttribute('href'))!;
        await item.tap();
        await page.waitForURL((u) => u.pathname === href);
        await page.waitForLoadState('load');
        await page.waitForTimeout(1500);
        const shifts = await page.evaluate(() => (window as any).__shifts as { value: number; sources: string[] }[]);
        const sum = shifts.reduce((s, e) => s + e.value, 0);
        expect(sum, `posun rozvržení na ${href}: ${JSON.stringify(shifts)}`).toBe(0);
      }
    });
  }
});

/**
 * Deterministická varianta: na pomalém telefonu se stránka vykreslí dřív, než doběhnou
 * modulové skripty (<script type="module">). Rozvržení bez nich (jen s inline skriptem
 * v <head>, který nastaví .js a motiv) musí být stejné jako po jejich doběhnutí –
 * jinak se prvek „objeví až skriptem“ a stránka poskočí (PR #9).
 */
const LAYOUT_PROBE = () => {
  const skip = (el: Element) => el.closest('[data-hero-scene], model-viewer, svg, iframe, script, style, template');
  return [...document.querySelectorAll('body *')]
    .filter((el) => !skip(el))
    .map((el) => {
      const r = el.getBoundingClientRect();
      const name = el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).filter((c) => !c.startsWith('astro-')).slice(0, 2).join('.') : '');
      return `${name} ${Math.round(r.x + scrollX)},${Math.round(r.y + scrollY)} ${Math.round(r.width)}×${Math.round(r.height)}`;
    });
};

test.describe('rozvržení nečeká na skripty', () => {
  test.beforeEach(({}, info) => test.skip(!isMobile(info.project.name), 'jen telefon'));

  for (const lang of LANGS) {
    for (const p of PAGES) {
      test(`/${lang}${p}`, async ({ page }) => {
        await page.goto(lang + p);
        await page.waitForLoadState('load');
        await page.waitForTimeout(300);
        const full = await page.evaluate(LAYOUT_PROBE);

        // stejná stránka bez modulových skriptů = první snímek na pomalém zařízení
        await page.route('**/*', async (route) => {
          if (route.request().resourceType() !== 'document') return route.continue();
          const res = await route.fetch();
          const html = (await res.text()).replace(/<script type="module"[\s\S]*?<\/script>/g, '');
          await route.fulfill({ response: res, body: html });
        });
        await page.goto('about:blank');
        await page.goto(lang + p);
        await page.waitForLoadState('load');
        await page.waitForTimeout(300);
        const firstPaint = await page.evaluate(LAYOUT_PROBE);
        await page.unroute('**/*');

        const diff: string[] = [];
        for (let i = 0; i < Math.max(full.length, firstPaint.length) && diff.length < 8; i++) {
          if (full[i] !== firstPaint[i]) diff.push(`před skripty: ${firstPaint[i]}  →  po: ${full[i]}`);
        }
        expect(diff, 'rozvržení se po doběhnutí skriptů změní (prvek se ukáže/změní až skriptem)').toEqual([]);
      });
    }
  }
});

/* ------------------------------------------------------------------ */
/* 3. Stavy ovladačů                                                   */
/* ------------------------------------------------------------------ */

test.describe('po klepnutí nezůstane zvýraznění (telefon)', () => {
  test.beforeEach(({}, info) => test.skip(!isMobile(info.project.name), 'jen telefon'));

  for (const scheme of SCHEMES) {
    for (const c of CONTROLS) {
      test(`${c.name} – ${scheme}`, async ({ page }) => {
        const cdp = await page.context().newCDPSession(page);
        await touchMedia(cdp, scheme);
        await page.goto(c.path);
        await stayOnPage(page);
        await page.locator(c.target).first().tap();
        await page.waitForTimeout(250);
        await settle(page);
        const st = await page.evaluate((sel) => {
          const el = document.querySelector(sel)!;
          const a = document.activeElement;
          return { hover: el.matches(':hover'), active: el.matches(':active'), focus: el.matches(':focus'), focusVisible: el.matches(':focus-visible') || !!el.querySelector(':focus-visible'), activeEl: a ? a.tagName + '.' + a.className : null };
        }, c.target);
        expect(await layerOpacity(page, c, true), `${c.name}: po klepnutí zůstala stavová vrstva ${JSON.stringify(st)}`).toBe(0);
      });
    }
  }
});

test.describe('myš a klávesnice (desktop)', () => {
  test.beforeEach(({}, info) => test.skip(isMobile(info.project.name), 'jen desktop'));

  for (const c of CONTROLS) {
    test(`${c.name} – hover myší`, async ({ page }) => {
      await page.goto(c.path);
      const target = page.locator(c.target).first();
      await target.hover();
      await page.waitForTimeout(250);
      await settle(page);
      expect(await layerOpacity(page, c, false), `${c.name}: hover myší nic nezvýraznil`).toBeGreaterThan(0);
      await page.mouse.move(2, 600); // pryč z ovladače
      await page.waitForTimeout(250);
      await settle(page);
      expect(await layerOpacity(page, c, false), `${c.name}: zvýraznění po odjetí myší nezmizelo`).toBe(0);
    });

    test(`${c.name} – fokus z klávesnice`, async ({ page }) => {
      await page.goto(c.path);
      const target = page.locator(c.target).first();
      const focusEl = c.focus ? target.locator(c.focus).first() : target;
      const ringEl = c.ring ? target.locator(c.ring).first() : target;
      await page.keyboard.press('Shift'); // poslední interakce = klávesnice → :focus-visible
      await focusEl.focus();
      expect(await focusEl.evaluate((el) => el.matches(':focus-visible'))).toBe(true);
      const ring = await ringEl.evaluate((el) => {
        const s = getComputedStyle(el);
        return { style: s.outlineStyle, width: parseFloat(s.outlineWidth) };
      });
      expect(ring.style, `${c.name}: fokus z klávesnice nemá viditelný obrys`).not.toBe('none');
      expect(ring.width).toBeGreaterThan(0);
    });
  }
});
