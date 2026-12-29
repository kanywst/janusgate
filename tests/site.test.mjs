import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parse } from 'yaml';

const dist = new URL('../dist/', import.meta.url);
const dir = new URL('../src/content/entries/', import.meta.url);
const read = (path) => readFileSync(new URL(path, dist), 'utf8');
const entries = readdirSync(dir).map((f) => ({ id: f.replace('.yaml', ''), ...parse(readFileSync(new URL(f, dir), 'utf8')) }));
const langs = { en: '', ja: 'ja/' };
const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const visible = (html) => html.replace(/<[^>]+>/g, '').replace(/&(?:quot|#34|#39);|["'“”‘’\s]/g, '');
// Every declared link as [earlier, later], whichever file it is written in.
const links = entries.flatMap((e) => [
  ...[...(e.replaced ?? []), ...(e.builds_on ?? [])].map((old) => [old, e.id]),
  ...(e.replaced_by ?? []).map((now) => [e.id, now]),
]);

for (const [lang, at] of Object.entries(langs)) {
  test(`${lang}: every entry is on the glossary, the timeline and the map`, () => {
    for (const page of ['index.html', 'timeline/index.html', 'map/index.html']) {
      const html = read(at + page);
      assert.match(html, new RegExp(`<html lang="${lang}"`));
    }
    const count = (page, pattern) => [...read(at + page).matchAll(pattern)].map((m) => m[1]).sort();
    const ids = entries.map((e) => e.id).sort();
    assert.deepEqual(count('index.html', /<li data-keys="[^"]*" data-text="[^"]*"[^>]*>\s*<a href="[^"]*entries\/([^"/]+)\/"/g), ids);
    assert.deepEqual(count('timeline/index.html', /<h3[^>]*>\s*<a href="[^"]*entries\/([^"/]+)\/"/g), ids);
    assert.deepEqual(count('map/index.html', /id="m-([^"]+)"/g), ids);
  });

  test(`${lang}: every entry page shows its sentence, its sources and what is around it`, () => {
    for (const e of entries) {
      const html = read(`${at}entries/${e.id}/index.html`);
      assert.ok(visible(html).includes(visible(escape(e.one_line[lang]))), `${e.id}: one_line`);
      for (const s of e.sources) assert.ok(html.includes(`href="${s.url.replaceAll('&', '&amp;')}"`), `${e.id}: ${s.url}`);
      for (const part of ['before', 'after', 'beside']) assert.ok(html.includes(`class="${part}"`), `${e.id}: ${part}`);
    }
    for (const [old, now] of links) {
      const before = read(`${at}entries/${now}/index.html`).split('class="before"')[1].split('class="after"')[0];
      assert.ok(before.includes(`entries/${old}/`), `${now}: ${old} is not under "before"`);
      const after = read(`${at}entries/${old}/index.html`).split('class="after"')[1].split('class="beside"')[0];
      assert.ok(after.includes(`entries/${now}/`), `${old}: ${now} is not under "after"`);
    }
  });

  test(`${lang}: search engines get the right address and translation`, () => {
    const site = 'https://kanywst.github.io/janusgate/';
    for (const path of ['', 'timeline/', 'map/', ...entries.map((e) => `entries/${e.id}/`)]) {
      const html = read(`${at}${path}index.html`);
      assert.ok(html.includes(`rel="canonical" href="${site}${at}${path}"`), path);
      assert.ok(html.includes(`hreflang="en" href="${site}${path}"`), path);
      assert.ok(html.includes(`hreflang="ja" href="${site}ja/${path}"`), path);
    }
  });
}

test('every draft page says it is a draft, with its group and version', () => {
  const drafts = entries.filter((e) => e.status === 'draft');
  assert.ok(drafts.length > 0);
  for (const e of drafts) {
    const html = read(`entries/${e.id}/index.html`);
    assert.ok(html.includes('Draft, not final'), e.id);
    assert.ok(visible(html).includes(visible(escape(`${e.draft.name}, version ${e.draft.version} of ${e.draft.date}. ${e.draft.group}.`))), e.id);
    if (e.draft.name.startsWith('draft-')) assert.ok(e.sources.some((s) => s.url.includes(e.draft.name)), `${e.id}: the draft itself is not a source`);
  }
});

test('an entry never comes before what it builds on', () => {
  const byId = Object.fromEntries(entries.map((e) => [e.id, e]));
  for (const [old, now] of links) {
    // Drafts of the same work overlap, so only finished entries are held to this.
    if (byId[now].status === 'draft' || byId[old].status === 'draft') continue;
    assert.ok(byId[old].year <= byId[now].year, `${now} (${byId[now].year}) comes after ${old} (${byId[old].year})`);
  }
});

test('no two entries share a name or an abbreviation that would send a reader to the wrong one', () => {
  const mustFind = { OAuth: 'oauth-2', OIDC: 'openid-connect', IdP: 'identity-provider', PDP: 'pdp-pep', PEP: 'pdp-pep', RBAC: 'rbac', ABAC: 'abac', ReBAC: 'rebac', mTLS: 'mtls', SVID: 'svid' };
  for (const [word, id] of Object.entries(mustFind)) {
    const owners = entries.filter((e) => [e.name, ...(e.aliases ?? [])].some((k) => k.toLowerCase() === word.toLowerCase())).map((e) => e.id);
    assert.deepEqual(owners, [id], word);
  }
});

test('every internal link, anchor and asset exists', () => {
  const pages = Object.values(langs).flatMap((at) => ['', 'timeline/', 'map/', ...entries.map((e) => `entries/${e.id}/`)].map((p) => `${at}${p}index.html`));
  for (const page of [...pages, '404.html']) {
    for (const [, url] of read(page).matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
      assert.ok(url.startsWith('/janusgate/'), `${page}: ${url} is outside the base path`);
      const [path, anchor] = decodeURIComponent(url.slice('/janusgate/'.length)).split('#');
      const file = path === '' || path.endsWith('/') ? `${path}index.html` : path;
      assert.ok(existsSync(new URL(file, dist)), `${page}: ${url}`);
      if (anchor) assert.ok(read(file).includes(`id="${anchor}"`), `${page}: ${url}`);
    }
    for (const [, image] of read(page).matchAll(/property="og:image" content="https:\/\/kanywst\.github\.io\/janusgate\/([^"]+)"/g)) {
      assert.ok(existsSync(new URL(image, dist)), `${page}: ${image}`);
    }
  }
});
