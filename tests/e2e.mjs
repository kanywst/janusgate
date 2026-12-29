// Browser checks against dist/: search, keyboard, filter, map, language, theme, small screens, contrast.
//   npm run build && npm run e2e
// Needs `npx playwright install chromium` once. SHOTS=<folder> also saves screenshots there.
import { readdirSync } from 'node:fs';
import { chromium } from 'playwright';
import { serve } from '../scripts/serve.mjs';

const total = readdirSync('src/content/entries').filter((f) => f.endsWith('.yaml')).length;
let failed = 0;
const check = (name, pass, detail = '') => {
  if (!pass) failed++;
  if (!pass || !process.env.QUIET) console.log(`${pass ? 'ok  ' : 'FAIL'} ${name}${pass ? '' : ` ${detail}`}`);
};
const { base, stop } = await serve();
const browser = await chromium.launch();

async function behaviour() {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: 'light' })).newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && errors.push(m.text()));
  const found = async (text) => {
    await page.fill('#q', text);
    return page.locator('.lookup li:visible a').evaluateAll((all) => all.map((a) => a.pathname.split('/').at(-2)));
  };
  const first = { OAuth: 'oauth-2', oauth: 'oauth-2', OIDC: 'openid-connect', IdP: 'identity-provider', PDP: 'pdp-pep', PEP: 'pdp-pep', RBAC: 'rbac', ABAC: 'abac', ReBAC: 'rebac', mTLS: 'mtls', SVID: 'svid', 'rfc 8693': 'token-exchange', パスキー: 'passkey', ケルベロス: 'kerberos', ロール: 'rbac', 最小権限: 'least-privilege' };

  await page.goto(base);
  check('the home page lists everything', (await page.locator('.answers ul li:visible').count()) === total);
  check('the search list stays closed until something is typed', !(await page.locator('.results').isVisible()));
  await page.hover('.token .q4');
  check('pointing at a piece of the token marks its answer', (await page.locator('.home').getAttribute('data-on')) === '4');
  await page.keyboard.press('/');
  check('the slash key goes to the search', await page.evaluate(() => document.activeElement.id === 'q'));
  for (const [word, id] of Object.entries(first)) {
    const got = await found(word);
    check(`"${word}" finds ${id} first`, got[0] === id, got.slice(0, 4).join());
  }
  // Other entries may match these too, so only the presence is checked.
  const among = { TOTP: 'one-time-password', BeyondCorp: 'zero-trust', "company's": 'id-jag', '1人ずつではなく': 'id-jag',  MFA: 'multi-factor-authentication', SSO: 'single-sign-on', 'token-exchange': 'token-exchange', 'refresh-token': 'refresh-token', 'zero trust': 'zero-trust', 'zero-trust': 'zero-trust', 'least-privilege': 'least-privilege', 'single sign on': 'single-sign-on', 'OAuth2.0': 'oauth-2', OAuth1: 'oauth-1', ouath: 'oauth-2', oath: 'oauth-2', kerberous: 'kerberos', passwords: 'password', 'what is oauth': 'oauth-2', OAuthとは: 'oauth-2', 'JWT token': 'jwt', 'sso login': 'single-sign-on', 'トークン 交換': 'token-exchange', ぱすきー: 'passkey', 'API key': 'api-key', 'ＯＡｕｔｈ': 'oauth-2' };
  for (const [word, id] of Object.entries(among)) check(`"${word}" finds ${id}`, (await found(word)).includes(id));
  check('a short abbreviation does not match inside words', (await found('mac')).every((id) => ['mandatory-access-control', 'macaroons', 'ngac', 'oauth-2', 'service-account'].includes(id)));
  check('a word that matches nothing says so', (await found('zzzz')).length === 0 && (await page.locator('.none').isVisible()));

  check('"entra" does not match "central"', !(await found('entra')).includes('radius'));

  await found('oauth');
  await page.keyboard.press('Enter');
  await page.waitForURL(/entries\/oauth-2\//);
  check('Enter opens the first result', (await page.locator('h1').textContent()) === 'OAuth 2.0');
  check('the page marks its question', (await page.locator('.asks').textContent()).trim() === 'On whose behalf?');
  check('before and after are on the first screen', await page.locator('.before a').first().evaluate((a) => a.getBoundingClientRect().bottom < innerHeight));
  await page.click('.before a[href*="/oauth-1/"]');
  await page.waitForURL(/entries\/oauth-1\//);
  check('an earlier entry leads back to the later one', (await page.locator('.after a').allTextContents()).some((t) => t.includes('OAuth 2.0')));
  await page.click('.lang');
  await page.waitForURL(/ja\/entries\/oauth-1\//);
  check('the language switch stays on the entry', (await page.locator('html').getAttribute('lang')) === 'ja');
  check('English abbreviations work on the Japanese page', (await found('oidc'))[0] === 'openid-connect');

  await page.goto(base);
  await found('kerberos');
  await page.locator('.lookup li:visible a').first().click();
  await page.waitForURL(/entries\/kerberos\//);
  await page.goBack();
  const typed = await page.inputValue('#q');
  if (typed) await page.focus('#q');
  const left = await page.locator('.lookup li:visible').count();
  check('after the back button the list agrees with the search box', typed ? left > 0 && left < total : left === 0, `"${typed}" ${left}`);

  await page.goto(base);
  await page.fill('#q', 'oauth');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  check('arrow keys move through the list', await page.evaluate(() => document.activeElement === document.querySelectorAll('.lookup li:not([hidden]) a')[2]));
  await page.keyboard.press('Escape');
  check('Escape closes the search list', !(await page.locator('.results').isVisible()) && (await page.evaluate(() => document.activeElement.id === 'q')));

  await page.goto(`${base}timeline/`);
  check('the timeline shows everything', (await page.locator('.timeline section li:visible').count()) === total);
  await page.locator('.filter label').nth(5).click();
  const five = await page.locator('.timeline section li:visible').count();
  check('the timeline filter keeps one question', five > 0 && five < total && (await page.locator('.timeline section li:visible:not([data-q="5"])').count()) === 0);
  const years = await page.locator('.timeline .year').evaluateAll((all) => all.map((y) => parseInt(y.textContent)));
  check('the timeline runs forward', years.every((y, i) => i === 0 || years[i - 1] <= y));

  await page.goto(`${base}timeline/`);
  await page.locator('.filter label').nth(5).click();
  check('the filter hides decades with nothing in them', (await page.locator('.timeline section:visible').count()) === (await page.locator('.timeline section:visible:has(li:visible)').count()) && (await page.locator('.jump a:visible').count()) === (await page.locator('.timeline section:visible').count()));

  await page.goto(`${base}map/#q3`);
  check('a link to a question marks its band', (await page.locator('.chart h2:target').textContent()) === 'On whose behalf?');
  await page.goto(`${base}map/`);
  check('the map traces OpenID Connect from the start', (await page.locator('.tell').textContent()).startsWith('OpenID Connect'));
  await page.hover('#m-pkce');
  check('the map tells what a term means', (await page.locator('.tell').textContent()).endsWith(await page.locator('#m-pkce').getAttribute('data-line')));
  check('the map follows the lines back to the first ancestor', (await page.locator('#m-oauth-1').getAttribute('class')).includes('near') && (await page.locator('.chart path.on').count()) > 3);
  for (const [lang, width] of ['', 'ja/'].flatMap((l) => [1249, 1280, 1600].map((w) => [l, w]))) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(`${base}${lang}map/`);
    await page.evaluate(() => document.fonts.ready);
    const clash = await page.evaluate(() => {
      const boxes = [...document.querySelectorAll('.chart li')].map((li) => [li.querySelector('a').id, li.getBoundingClientRect()]);
      const edge = document.documentElement.clientWidth;
      return boxes.flatMap(([a, r], i) => [
        ...(r.left < 150 || r.right > edge ? [`${a} leaves the chart`] : []),
        ...boxes.slice(i + 1).filter(([, o]) => r.left < o.right && o.left < r.right && r.top + 2 < o.bottom && o.top + 2 < r.bottom).map(([b]) => `${a} covers ${b}`),
      ]);
    });
    check(`${lang}map: no two names overlap at ${width} px`, clash.length === 0, clash.slice(0, 4).join(', '));
  }

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.evaluate(() => [...document.querySelectorAll('.chart li a')].at(-1).focus());
  await page.evaluate(() => new Promise(requestAnimationFrame));
  check('the line about a term does not cover it', await page.evaluate(() => document.activeElement.getBoundingClientRect().top >= document.querySelector('.tell').getBoundingClientRect().bottom));

  await page.click('#theme');
  await page.reload();
  check('dark mode is remembered', (await page.locator('html').getAttribute('data-theme')) === 'dark');
  const lost = await page.goto(`${base}entries/nothing/`);
  check('an unknown address gets the 404 page', lost.status() === 404 && (await page.locator('.missing').isVisible()));
  check('no browser errors', errors.length === 0, errors.join(' | '));
  await page.context().close();
}

// Contrast of every visible piece of text against the nearest painted background.
function lowContrast() {
  const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgb = (c) => {
    probe.clearRect(0, 0, 1, 1);
    probe.fillStyle = c;
    probe.fillRect(0, 0, 1, 1);
    return [...probe.getImageData(0, 0, 1, 1).data];
  };
  const lum = ([r, g, b]) => {
    const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const behind = (el) => {
    for (let e = el; e; e = e.parentElement) {
      const color = rgb(getComputedStyle(e).backgroundColor);
      if (color[3] === 255) return color;
    }
    return [255, 255, 255];
  };
  const bad = new Set();
  for (const el of document.querySelectorAll('body *')) {
    if (![...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) || !el.checkVisibility() || el.closest('script, style, svg, .skip')) continue;
    const [a, b] = [lum(rgb(getComputedStyle(el).color)), lum(behind(el))];
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    if (ratio < 7) bad.add(`${el.tagName}.${el.className} ${ratio.toFixed(1)}`);
  }
  return [...bad];
}

async function layout(width, colorScheme) {
  const context = await browser.newContext({ viewport: { width, height: 800 }, colorScheme });
  const page = await context.newPage();
  const paths = { home: '', timeline: 'timeline/', map: 'map/', oauth: 'entries/oauth-2/', long: 'entries/id-jag/', longest: 'entries/backchannel-logout/', draft: 'entries/agent-identity/' };
  for (const [name, path] of Object.entries(paths)) {
    for (const lang of ['', 'ja/']) {
      await page.goto(base + lang + path);
      await page.evaluate(() => document.fonts.ready);
      // The marker is still being drawn when the page opens, and the colors halfway are not the ones to read.
      await page.evaluate(() => document.getAnimations().forEach((a) => a.finish()));
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      const bad = await page.evaluate(lowContrast);
      const label = `${lang ? 'ja' : 'en'}-${name}-${width}-${colorScheme}`;
      check(`${label}: fits and is readable`, wide <= 0 && bad.length === 0, `overflow ${wide}, contrast ${bad.slice(0, 3)}`);
      if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${label}.png` });
    }
  }
  await context.close();
}

async function header() {
  const page = await browser.newPage();
  for (const lang of ['', 'ja/']) {
    // The bold link is the current page, so each page has its own width.
    for (const path of ['', 'timeline/', 'map/']) {
      await page.goto(base + lang + path);
      await page.evaluate(() => document.fonts.ready);
      const broken = [];
      for (let width = 320; width <= 1280; width += 20) {
        await page.setViewportSize({ width, height: 800 });
        const [row, wide] = await page.evaluate(() => {
          const middles = ['.logo', '.bar nav', '.lang', '#theme'].map((q) => document.querySelector(q).getBoundingClientRect()).map((r) => r.top + r.height / 2);
          return [Math.max(...middles) - Math.min(...middles), document.documentElement.scrollWidth - innerWidth];
        });
        if (row > 4 || wide > 0) broken.push(width);
      }
      check(`${lang}${path}: the header links stay in one row from 320 to 1280 px`, broken.length === 0, broken.join(' '));
    }
  }
  await page.close();
}

try {
  await Promise.all([behaviour(), header(), layout(1280, 'light'), layout(1280, 'dark'), layout(390, 'light'), layout(390, 'dark'), layout(768, 'light')]);
  if (process.env.OG) {
    for (const lang of ['en', 'ja']) {
      const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, colorScheme: 'light' });
      await page.goto(base + (lang === 'ja' ? 'ja/' : ''));
      await page.addStyleTag({ content: '.bar,.foot,.answers,.janus p{display:none!important}body{overflow:hidden}.home .intro{display:block;padding:44px 0 26px}.intro h1{font-size:92px;font-weight:700}.intro p{max-width:none;margin-top:10px;font-size:33px}main{padding:0 56px}.token{font-size:31px;line-height:1.5}.token .mark{animation:none!important}.janus{position:absolute;right:56px;top:36px;padding:0;border:0}.janus img{width:auto;height:190px}' });
      await page.evaluate(() => {
        // The page title is "janusgate: what the site is for".
        const [name, line] = document.title.split(': ');
        document.querySelector('.intro h1').textContent = name;
        document.querySelector('.intro p').textContent = line;
      });
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: `public/og-${lang}.png` });
    }
  }
} finally {
  await browser.close();
  stop();
}
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
