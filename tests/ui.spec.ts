/**
 * Testy chování v prohlížeči (telefon s Androidem + desktop):
 *   1. pevné prvky (horní lišta, boční osa) nezávisí na safe-area insetu (PR #10)
 *   2. posun rozvržení při načtení a rozvržení nečeká na skripty (PR #9)
 *   3. zvýraznění, které po klepnutí „visí“; hover myší a fokus z klávesnice (PR #11)
 *   4. boční osa: scroll-spy, průběh, skok na sekci
 *   5. přepnutí jazyka na místě (bez načtení stránky)
 *   6. detail projektu, staré adresy, odkazy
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
  { name: 'filter chip', path: '', target: '[data-filter]:not([aria-pressed="true"]):not(:disabled)', layer: { mobile: null, desktop: null, pseudo: '::before' } },
  { name: 'bod boční osy', path: '', target: '.rail a:not([aria-current])', layer: { mobile: '.rail-dot', desktop: '.rail-dot', pseudo: '::before' } },
  { name: 'bod boční osy (detail)', path: 'projects/ezdraft/', target: '.rail a:not([aria-current])', layer: { mobile: '.rail-dot', desktop: '.rail-dot', pseudo: '::before' } },
  { name: 'tlačítko', path: '', target: '.md-button--filled', layer: { mobile: null, desktop: null, pseudo: '::before' } },
  { name: 'karta projektu', path: '', target: '.project-card', layer: { mobile: null, desktop: null, pseudo: '::after' }, focus: '.title a' },
];

/** úvodní stránka a detail projektu (jiné stránky už nejsou – jen přesměrování) */
const PAGES = ['', 'projects/ezdraft/'];
const LANGS = ['', 'en/'];
const SCHEMES = ['dark', 'light'] as const;
const SECTIONS = ['uvod', 'projekty', 'o-mne', 'kontakt'];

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

/** Klepnutí na telefonu, kliknutí myší na desktopu. */
async function press(page: Page, selector: string, mobile: boolean) {
  const el = page.locator(selector).first();
  if (mobile) await el.tap();
  else await el.click();
}

/**
 * Klepnutí na místě, kde prvek právě je – bez posunu stránky. Playwright před
 * klepnutím/kliknutím prvek „posouvá do pohledu“, u lepivé lišty tím ale odroluje
 * stránku (skutečný uživatel nic takového nedělá).
 */
async function pressInPlace(page: Page, selector: string, mobile: boolean) {
  const box = (await page.locator(selector).first().boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  if (mobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

/** Počká, až se stránka přestane posouvat (plynulé posouvání po kotvě). */
async function scrollEnd(page: Page) {
  await page.waitForTimeout(100);
  await page.evaluate(() => ((window as any).__lastY = undefined));
  await page.waitForFunction(
    () => {
      const w = window as any;
      const still = w.__lastY !== undefined && Math.abs(w.__lastY - window.scrollY) < 0.5;
      w.__lastY = window.scrollY;
      return still;
    },
    null,
    { polling: 250, timeout: 10_000 },
  );
}

async function fixedBoxes(page: Page) {
  return page.evaluate(() => {
    const r = (el: Element | null) => {
      if (!el) return null;
      const b = el.getBoundingClientRect();
      return [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)];
    };
    return {
      rail: r(document.querySelector('.rail')),
      dots: [...document.querySelectorAll('.rail .rail-dot')].map(r),
      topBar: r(document.querySelector('.top-app-bar')),
      mainPaddingRight: getComputedStyle(document.querySelector('main')!).paddingRight,
    };
  });
}

/* ------------------------------------------------------------------ */
/* 1. Pevné prvky a safe-area inset (telefon)                          */
/* ------------------------------------------------------------------ */

test.describe('lišta a boční osa nezávisí na safe-area insetu', () => {
  test.beforeEach(({}, info) => test.skip(!isMobile(info.project.name), 'jen telefon'));

  for (const lang of LANGS) {
    for (const p of PAGES) {
      test(`/${lang}${p}`, async ({ page }) => {
        await page.goto(lang + p);
        const cdp = await page.context().newCDPSession(page);
        const before = await fixedBoxes(page);
        expect(before.rail, 'boční osa chybí').not.toBeNull();
        expect(before.dots).toHaveLength(SECTIONS.length);
        for (const d of before.dots) {
          // dotyková plocha bodu aspoň 48 × 48 px
          expect(d![2]).toBeGreaterThanOrEqual(48);
          expect(d![3]).toBeGreaterThanOrEqual(48);
        }

        // Chrome na Androidu v prvním snímku stránky krátce vrací nenulový inset (PR #10)
        await cdp.send('Emulation.setSafeAreaInsetsOverride', {
          insets: { top: 24, bottom: 34, left: 0, right: 16 },
        });
        await page.waitForTimeout(150);
        const withInset = await fixedBoxes(page);
        await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: {} });

        expect(withInset, 'lišta/osa se změnila s nenulovým safe-area insetem').toEqual(before);
      });
    }
  }
});

test.describe('boční osa nepřekrývá obsah', () => {
  for (const p of PAGES) {
    test(`/${p}`, async ({ page }) => {
      await page.goto(p);
      const overlap = await page.evaluate(() => {
        const rail = document.querySelector('.rail')!.getBoundingClientRect();
        const bad: string[] = [];
        for (const el of document.querySelectorAll('main .container, main .container--narrow')) {
          const r = el.getBoundingClientRect();
          if (r.width && r.right > rail.left + 0.5) bad.push(`${el.className}: ${Math.round(r.right)} > ${Math.round(rail.left)}`);
        }
        return bad;
      });
      expect(overlap, 'obsah zasahuje pod boční osu').toEqual([]);
    });
  }
});

/* ------------------------------------------------------------------ */
/* 2. Posun rozvržení                                                  */
/* ------------------------------------------------------------------ */

async function watchShifts(page: Page) {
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
}

test.describe('posun rozvržení při načtení (CLS 0)', () => {
  test.beforeEach(({}, info) => test.skip(!isMobile(info.project.name), 'jen telefon'));

  const cases = [
    ...LANGS.flatMap((lang) => PAGES.map((p) => ({ name: `/${lang}${p}`, path: lang + p, saved: null as string | null }))),
    // uložená angličtina na české adrese: jazyk přepne inline skript ještě před vykreslením
    { name: '/ s uloženou angličtinou', path: '', saved: 'en' },
    { name: '/projects/ezdraft/ s uloženou angličtinou', path: 'projects/ezdraft/', saved: 'en' },
  ];

  for (const c of cases) {
    test(c.name, async ({ page }) => {
      test.setTimeout(60_000);
      await watchShifts(page);
      if (c.saved) await page.addInitScript((l) => localStorage.setItem('lang', l), c.saved);
      const cdp = await page.context().newCDPSession(page);
      // Headless Chrome bez obrazovky vynechává snímky a posun mezi nimi pak nenahlásí.
      // Screencast ho nutí vykreslit každý snímek jako skutečný displej.
      cdp.on('Page.screencastFrame', (f) => {
        cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
      });
      await cdp.send('Page.enable');
      await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 10, maxWidth: 200, maxHeight: 400, everyNthFrame: 1 });
      await page.goto(c.path);
      await page.waitForLoadState('load');
      // zpomalení až po prvním načtení (písmo a skripty jsou pak v mezipaměti jako u návštěvníka)
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      await cdp.send('Network.enable');
      await cdp.send('Network.emulateNetworkConditions', {
        offline: false, latency: 150, downloadThroughput: 200_000, uploadThroughput: 90_000,
      });
      await page.reload();
      await page.waitForLoadState('load');
      await page.waitForTimeout(1500);
      const shifts = await page.evaluate(() => (window as any).__shifts as { value: number; sources: string[] }[]);
      const sum = shifts.reduce((s, e) => s + e.value, 0);
      expect(sum, `posun rozvržení: ${JSON.stringify(shifts)}`).toBe(0);
    });
  }
});

/**
 * Deterministická varianta: na pomalém telefonu se stránka vykreslí dřív, než doběhnou
 * modulové skripty (<script type="module">). Rozvržení bez nich (jen s inline skriptem
 * v <head>, který nastaví .js, motiv a jazyk) musí být stejné jako po jejich doběhnutí –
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

  const cases = [
    ...LANGS.flatMap((lang) => PAGES.map((p) => ({ name: `/${lang}${p}`, path: lang + p, saved: null as string | null }))),
    { name: '/ s uloženou angličtinou', path: '', saved: 'en' },
  ];

  for (const c of cases) {
    test(c.name, async ({ page }) => {
      if (c.saved) await page.addInitScript((l) => localStorage.setItem('lang', l), c.saved);
      await page.goto(c.path);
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
      await page.goto(c.path);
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

/* ------------------------------------------------------------------ */
/* 4. Boční osa: scroll-spy, průběh, skok na sekci                     */
/* ------------------------------------------------------------------ */

const railState = (page: Page) =>
  page.evaluate(() => {
    const rail = document.querySelector<HTMLElement>('.rail')!;
    const current = [...rail.querySelectorAll<HTMLElement>('a[aria-current]')].map((a) => a.dataset.railItem);
    return { current, progress: parseFloat(rail.style.getPropertyValue('--rail-progress') || '0') };
  });

test.describe('boční osa', () => {
  test('bez JS fungují odkazy na kotvy, každá sekce existuje', async ({ page }) => {
    await page.goto('');
    const hrefs = await page.locator('.rail a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    expect(hrefs).toEqual(SECTIONS.map((s) => `#${s}`));
    for (const s of SECTIONS) await expect(page.locator(`main > section#${s}`)).toHaveCount(1);
    await expect(page.locator('nav.rail')).toHaveAttribute('aria-label', /.+/);
  });

  test('scroll-spy: po odscrollování je aktivní správný bod a průběh roste', async ({ page }) => {
    await page.goto('');
    await page.waitForLoadState('load');
    let last = -1;
    for (const id of SECTIONS) {
      await page.evaluate((s) => document.getElementById(s)!.scrollIntoView({ behavior: 'instant' }), id);
      await page.waitForTimeout(200);
      const st = await railState(page);
      expect(st.current, `po odscrollování na #${id}`).toEqual([id]);
      expect(st.progress, `průběh na #${id}`).toBeGreaterThanOrEqual(last);
      if (id !== SECTIONS[0]) expect(st.progress).toBeGreaterThan(last);
      last = st.progress;
    }
    // na konci stránky je linka vyplněná celá
    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
    await page.waitForTimeout(200);
    const end = await railState(page);
    expect(end.progress).toBeCloseTo(1, 2);
    expect(end.current).toEqual(['kontakt']);
    // průběh se kreslí přes transform, ne změnou rozměrů
    const fill = await page.evaluate(() => getComputedStyle(document.querySelector('.rail-fill')!).transform);
    expect(fill).not.toBe('none');
  });

  test('klepnutí na bod dostane sekci do viewportu', async ({ page }, info) => {
    const mobile = isMobile(info.project.name);
    await page.goto('');
    await page.waitForLoadState('load');
    for (const id of [...SECTIONS.slice(1), SECTIONS[0]]) {
      await press(page, `.rail a[data-rail-item="${id}"]`, mobile);
      await scrollEnd(page);
      const box = await page.evaluate((s) => {
        const r = document.getElementById(s)!.getBoundingClientRect();
        return { top: r.top, bottom: r.bottom, vh: window.innerHeight };
      }, id);
      expect(box.top, `#${id} je pod viewportem`).toBeLessThan(box.vh / 2);
      expect(box.bottom, `#${id} je nad viewportem`).toBeGreaterThan(0);
      await page.waitForTimeout(100);
      expect((await railState(page)).current).toEqual([id]);
    }
  });
});

/* ------------------------------------------------------------------ */
/* 5. Jazyk                                                            */
/* ------------------------------------------------------------------ */

const EN_TAGLINE = 'Designer & Marketing Specialist';
const CS_TAGLINE = 'Designér & marketingový specialista';

test.describe('přepnutí jazyka na místě', () => {
  test('texty, lang, title a adresa bez navigace; pozice zůstane; volba přežije reload', async ({ page }, info) => {
    const mobile = isMobile(info.project.name);
    await page.goto('');
    await page.waitForLoadState('load');
    await expect(page.locator('html')).toHaveAttribute('lang', 'cs');
    await expect(page.locator('#hero-title')).toHaveText(CS_TAGLINE, { useInnerText: true });

    await page.evaluate(() => {
      (window as any).__sameDocument = true;
      document.getElementById('o-mne')!.scrollIntoView({ behavior: 'instant' });
    });
    await page.waitForTimeout(200);
    const before = await page.evaluate(() => ({
      top: document.getElementById('o-mne')!.getBoundingClientRect().top,
      history: history.length,
    }));
    await pressInPlace(page, '[data-lang-switch]', mobile);

    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('#hero-title')).toHaveText(EN_TAGLINE, { useInnerText: true });
    const after = await page.evaluate(() => ({
      same: (window as any).__sameDocument === true,
      path: location.pathname,
      top: document.getElementById('o-mne')!.getBoundingClientRect().top,
      history: history.length,
      title: document.title,
      titleEn: document.documentElement.dataset.titleEn,
      desc: document.querySelector('meta[name="description"]')!.getAttribute('content'),
      descEn: document.documentElement.dataset.descEn,
      switchLabel: document.querySelector('[data-lang-switch]')!.getAttribute('aria-label'),
      checked: document.querySelector('[data-lang-switch]')!.getAttribute('aria-checked'),
      railLabel: document.querySelector('.rail')!.getAttribute('aria-label'),
      firstNav: (document.querySelector('.rail a .rail-label') as HTMLElement).innerText.trim(),
    }));
    expect(after.same, 'přepnutí načetlo novou stránku').toBe(true);
    expect(after.path).toBe('/portfolio/en/');
    expect(after.history, 'adresa se má měnit přes replaceState').toBe(before.history);
    expect(after.title).toBe(after.titleEn);
    expect(after.desc).toBe(after.descEn);
    expect(after.checked).toBe('true');
    expect(after.switchLabel).toMatch(/Language/);
    expect(after.railLabel).toBe('Main navigation');
    expect(after.firstNav).toBe('Home');
    await expect
      .poll(async () => Math.abs((await page.evaluate(() => document.getElementById('o-mne')!.getBoundingClientRect().top)) - before.top), {
        message: `sekce O mně se při přepnutí posunula (${before.top} → ${after.top})`,
        timeout: 2000,
      })
      .toBeLessThanOrEqual(2);
    // pozice drží i po doběhnutí dalších snímků
    await page.waitForTimeout(300);
    const settled = await page.evaluate(() => document.getElementById('o-mne')!.getBoundingClientRect().top);
    expect(Math.abs(settled - before.top), `sekce O mně: ${before.top} → ${after.top} → ${settled}`).toBeLessThanOrEqual(2);

    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('#hero-title')).toHaveText(EN_TAGLINE, { useInnerText: true });
    expect(new URL(page.url()).pathname).toBe('/portfolio/en/');

    // zpět do češtiny
    await pressInPlace(page, '[data-lang-switch]', mobile);
    await expect(page.locator('html')).toHaveAttribute('lang', 'cs');
    expect(await page.evaluate(() => location.pathname)).toBe('/portfolio/');
  });

  test('/en/ startuje anglicky, / česky (bez uložené volby)', async ({ page }) => {
    await page.goto('en/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('#hero-title')).toHaveText(EN_TAGLINE, { useInnerText: true });
    await expect(page.locator('[data-lang-switch]')).toHaveAttribute('aria-checked', 'true');
    await page.goto('');
    await expect(page.locator('html')).toHaveAttribute('lang', 'cs');
    await expect(page.locator('#hero-title')).toHaveText(CS_TAGLINE, { useInnerText: true });
  });

  test('uložená volba má přednost před adresou', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('lang', 'en'));
    await page.goto('');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('#hero-title')).toHaveText(EN_TAGLINE, { useInnerText: true });
    expect(new URL(page.url()).pathname).toBe('/portfolio/en/');
    // atributy srovná skript: přepínač ukazuje angličtinu, odkaz bez JS vede do češtiny
    await expect(page.locator('[data-lang-switch]')).toHaveAttribute('aria-checked', 'true');
    await expect(page.locator('[data-lang-switch]')).toHaveAttribute('href', '/portfolio/');
  });
});

test.describe('jazyk bez JavaScriptu', () => {
  test.use({ javaScriptEnabled: false });

  test('přepínač je odkaz na druhou jazykovou adresu', async ({ page }) => {
    await page.goto('');
    await expect(page.locator('html')).toHaveAttribute('lang', 'cs');
    await expect(page.locator('[data-lang-switch]')).toHaveAttribute('href', '/portfolio/en/');
    await page.locator('[data-lang-switch]').click();
    await page.waitForURL('**/portfolio/en/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('#hero-title')).toHaveText(EN_TAGLINE, { useInnerText: true });
    await expect(page.locator('[data-lang-switch]')).toHaveAttribute('href', '/portfolio/');
    // odkazy osy fungují i bez JS
    await page.locator('.rail a[data-rail-item="kontakt"]').click();
    await expect(page).toHaveURL(/#kontakt$/);
  });

  test('detail projektu: odkaz na druhou jazykovou verzi', async ({ page }) => {
    await page.goto('projects/ezdraft/');
    await expect(page.locator('[data-lang-switch]')).toHaveAttribute('href', '/portfolio/en/projects/ezdraft/');
  });
});

/* ------------------------------------------------------------------ */
/* 6. Detail projektu, filtr, staré adresy, odkazy                     */
/* ------------------------------------------------------------------ */

test.describe('detail projektu', () => {
  test('zpět na /#projekty, osa vede na úvodní stránku, přepínač jazyka funguje', async ({ page }, info) => {
    const mobile = isMobile(info.project.name);
    await page.goto('projects/ezdraft/');
    const back = page.locator('.back a:visible');
    await expect(back).toHaveAttribute('href', '/portfolio/#projekty');
    await expect(page.locator('.rail a[aria-current]')).toHaveAttribute('data-rail-item', 'projekty');
    await expect(page.locator('.rail a[data-rail-item="kontakt"]')).toHaveAttribute('href', '/portfolio/#kontakt');
    const csTitle = await page.locator('h1:visible').innerText();

    await page.evaluate(() => ((window as any).__sameDocument = true));
    await press(page, '[data-lang-switch]', mobile);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    expect(await page.evaluate(() => (window as any).__sameDocument)).toBe(true);
    expect(await page.evaluate(() => location.pathname)).toBe('/portfolio/en/projects/ezdraft/');
    await expect(page.locator('.back a:visible')).toHaveAttribute('href', '/portfolio/en/#projekty');
    await expect(page.locator('.rail a[data-rail-item="kontakt"]')).toHaveAttribute('href', '/portfolio/en/#kontakt');
    const enTitle = await page.locator('h1:visible').innerText();
    expect(enTitle.length).toBeGreaterThan(0);
    expect(await page.title()).toContain(enTitle);
    expect(csTitle.length).toBeGreaterThan(0);

    await page.locator('.back a:visible').click();
    await page.waitForURL((u) => u.pathname + u.hash === '/portfolio/en/#projekty');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });

  test('filtr projektů přežije cestu na detail a zpět', async ({ page }) => {
    await page.goto('');
    const chip = page.locator('[data-group="type"] [data-filter]:not([data-filter="all"]):not(:disabled)').first();
    const value = await chip.getAttribute('data-filter');
    await chip.click();
    await expect(chip).toHaveAttribute('aria-pressed', 'true');
    await page.locator('[data-project-list] li:not([hidden]) .title a:visible').first().click();
    await page.waitForURL('**/projects/**');
    // nová návštěva úvodní stránky v téže relaci (ne jen návrat z mezipaměti)
    await page.goto('');
    await expect(page.locator(`[data-group="type"] [data-filter="${value}"]`)).toHaveAttribute('aria-pressed', 'true');
    await page.goBack();
    await page.goBack();
    await expect(page.locator(`[data-group="type"] [data-filter="${value}"]`)).toHaveAttribute('aria-pressed', 'true');
  });
});

test.describe('staré adresy přesměrují na kotvy', () => {
  const OLD: [string, string][] = [
    ['projects/', '/portfolio/#projekty'],
    ['about/', '/portfolio/#o-mne'],
    ['contact/', '/portfolio/#kontakt'],
    ['en/projects/', '/portfolio/en/#projekty'],
    ['en/about/', '/portfolio/en/#o-mne'],
    ['en/contact/', '/portfolio/en/#kontakt'],
  ];
  for (const [from, to] of OLD) {
    test(`/${from} → ${to}`, async ({ page }) => {
      const res = await page.goto(from);
      expect(res?.status()).toBe(200);
      await page.waitForURL((u) => u.pathname + u.hash === to);
      await expect(page.locator(`#${to.split('#')[1]}`)).toBeVisible();
    });
  }
});

test.describe('odkazy', () => {
  test.beforeEach(({}, info) => test.skip(isMobile(info.project.name), 'stačí jednou (desktop)'));

  test('všechny interní odkazy vrací 200 a kotvy existují', async ({ page }) => {
    test.setTimeout(120_000);
    const seen = new Set<string>();
    const queue = ['/portfolio/', '/portfolio/en/'];
    const broken: string[] = [];
    const collect = () =>
      page.evaluate(() => {
        const out: string[] = [];
        for (const el of document.querySelectorAll('a[href], [data-cs-href], [data-en-href], link[rel~="icon"], link[rel="alternate"], link[rel="canonical"]')) {
          for (const attr of ['href', 'data-cs-href', 'data-en-href']) {
            const v = el.getAttribute(attr);
            if (v) out.push(new URL(v, location.href).href);
          }
        }
        for (const el of document.querySelectorAll('img[src], [data-cs-src]')) out.push(new URL(el.getAttribute('src')!, location.href).href);
        return out;
      });

    while (queue.length) {
      const path = queue.shift()!;
      if (seen.has(path)) continue;
      seen.add(path);
      const res = await page.goto(path);
      if (!res || res.status() !== 200) {
        broken.push(`${path}: ${res?.status()}`);
        continue;
      }
      if (!(await page.evaluate(() => !!document.querySelector('main')))) continue; // přesměrování
      for (const href of await collect()) {
        const u = new URL(href);
        const local = u.origin === new URL(page.url()).origin || u.href.startsWith('https://micin360.github.io/portfolio/');
        if (!local) continue;
        const p = u.pathname;
        if (u.hash) {
          // kotva na stránce: cíl musí existovat
          const target = p;
          if (!seen.has(`#${target}${u.hash}`)) {
            seen.add(`#${target}${u.hash}`);
            const ok = await page.request.get(target).then((r) => r.ok() ? r.text() : '');
            if (!ok.includes(`id="${u.hash.slice(1)}"`)) broken.push(`${path} → ${p}${u.hash}: kotva nenalezena`);
          }
        }
        if (/\.(webp|png|jpe?g|svg|ico|glb|gltf)$/i.test(p) || p.startsWith('/portfolio/images/')) {
          if (!seen.has(p)) {
            seen.add(p);
            const r = await page.request.get(p);
            if (!r.ok()) broken.push(`${path} → ${p}: ${r.status()}`);
          }
        } else if (p.startsWith('/portfolio/') && !seen.has(p)) {
          queue.push(p);
        }
      }
    }
    expect(broken).toEqual([]);
    expect(seen.size).toBeGreaterThan(10);
  });
});
