import assert from 'node:assert/strict';
import { createPublicKey, verify } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parse } from 'yaml';

const dist = new URL('../dist/', import.meta.url);
const dir = new URL('../src/content/entries/', import.meta.url);
const read = (path) => readFileSync(new URL(path, dist), 'utf8');
const files = readdirSync(dir).filter((f) => !f.startsWith('.'));
const entries = files.filter((f) => f.endsWith('.yaml')).map((f) => ({ id: f.replace('.yaml', ''), ...parse(readFileSync(new URL(f, dir), 'utf8')) }));
const langs = { en: '', ja: 'ja/' };
const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const visible = (html) => html.replace(/<[^>]+>/g, '').replace(/&(?:quot|#34|#39);|["'“”‘’\s]/g, '');
// What a text field looks like on the page: [[id]] shows the entry's name, [[id|words]] the words.
const shown = (text, lang) =>
  visible(escape(text.replace(/\[\[([^\]|]*)(?:\|([^\]]+))?\]\]/g, (_, id, words) => words ?? nameOf(entries.find((e) => e.id === id), lang))));
const nameOf = (e, lang) => (lang === 'ja' && e.name_ja) || e.name;
// Every declared link as [earlier, later], whichever file it is written in.
const links = entries.flatMap((e) => [
  ...[...(e.replaced ?? []), ...(e.builds_on ?? [])].map((old) => [old, e.id]),
  ...(e.replaced_by ?? []).map((now) => [e.id, now]),
]);

test('every entry file ends in .yaml, because the site loads nothing else', () => {
  assert.deepEqual(files.filter((f) => !f.endsWith('.yaml')), []);
});

for (const [lang, at] of Object.entries(langs)) {
  test(`${lang}: every entry is on the glossary, the timeline and the map`, () => {
    for (const page of ['index.html', 'timeline/index.html', 'map/index.html']) {
      const html = read(at + page);
      assert.match(html, new RegExp(`<html lang="${lang}"`));
    }
    const count = (page, pattern) => [...read(at + page).matchAll(pattern)].map((m) => m[1]).sort();
    const ids = entries.map((e) => e.id).sort();
    for (const page of ['index.html', 'timeline/index.html', 'map/index.html', 'entries/oauth-2/index.html'])
      assert.deepEqual(count(page, /<li data-keys="[^"]*" data-text="[^"]*"[^>]*>\s*<a href="[^"]*entries\/([^"/]+)\/"/g), ids, `search on ${page}`);
    const home = read(`${at}index.html`).split('class="answers"')[1].split(/<li id="q/).slice(1);
    for (const e of entries) assert.deepEqual(home.flatMap((part, i) => (part.includes(`entries/${e.id}/"`) ? [i + 1] : [])), [e.question], `${e.id} on the home page`);
    assert.deepEqual(count('timeline/index.html', /<h3[^>]*>\s*<a [^>]*href="[^"]*entries\/([^"/]+)\/"/g), ids);
    assert.deepEqual(count('map/index.html', /id="m-([^"]+)"/g), ids);
  });

  test(`${lang}: every entry page shows its sentence, its sources and what is around it`, () => {
    for (const e of entries) {
      const html = read(`${at}entries/${e.id}/index.html`);
      assert.ok(visible(html).includes(visible(escape(e.one_line[lang]))), `${e.id}: one_line`);
      for (const s of e.sources) assert.ok(html.includes(`href="${s.url.replaceAll('&', '&amp;')}"`), `${e.id}: ${s.url}`);
      for (const part of ['before', 'after', 'self', 'beside']) assert.ok(html.includes(`class="${part}"`), `${e.id}: ${part}`);
      const text = visible(html);
      for (const field of [e.why, e.still_used, e.also?.note, e.origin, e.unverified]) if (field) assert.ok(text.includes(shown(field[lang], lang)), `${e.id}: ${field[lang].slice(0, 40)}`);
      const main = html.split('<main')[1];
      for (const [, to] of main.matchAll(/href="\/janusgate\/((?:ja\/)?entries\/[^"]*)"/g)) assert.equal(to.startsWith('ja/'), lang === 'ja', `${e.id}: ${to} is in the other language`);
    }
    for (const [old, now] of links) {
      const before = read(`${at}entries/${now}/index.html`).split('class="before"')[1].split('class="after"')[0];
      assert.ok(before.includes(`entries/${old}/`), `${now}: ${old} is not under "before"`);
      // The label is on the item for this link, not only somewhere in the list.
      const label = before.split('<li').find((li) => li.includes(`entries/${old}/`));
      const byId = Object.fromEntries(entries.map((e) => [e.id, e]));
      const took = (byId[now].replaced ?? []).includes(old) || (byId[old].replaced_by ?? []).includes(now);
      assert.equal(/replaced by this|これに置き換えられた/.test(label), took, `${now}: wrong label on ${old}`);
      const after = read(`${at}entries/${old}/index.html`).split('class="after"')[1].split('class="self"')[0];
      assert.ok(after.includes(`entries/${now}/`), `${old}: ${now} is not under "after"`);
    }
  });

  test(`${lang}: the timeline has the right years and the map the right bands`, () => {
    const timeline = read(`${at}timeline/index.html`);
    const map = read(`${at}map/index.html`);
    const [grid, findings] = map.split('class="findings"');
    for (const e of entries) {
      const row = timeline.split('<li').find((li) => /<h3[^>]*>\s*<a [^>]*href="[^"]*entries\/([^"/]+)\/"/.exec(li)?.[1] === e.id);
      assert.equal(Number(/class="year"[^>]*>\s*(\d+)/.exec(row)?.[1]), e.year, e.id);
      assert.ok(row.includes(`data-q="${e.question}"`), e.id);
      const column = grid.split('<section').findIndex((s) => s.includes(`id="m-${e.id}"`));
      assert.equal(column, e.question, `${e.id} is in band ${column}`);
      assert.equal(visible(findings).includes(e.also ? shown(e.also.note[lang], lang) : '\0'), Boolean(e.also), `${e.id}: terms that almost belong to two questions`);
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
    assert.ok(visible(html).includes(visible(escape(`${e.draft.name}, version ${e.draft.version} of ${e.draft.date}. ${e.draft.group ?? 'Individual submission, no working group'}.`))), e.id);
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
  // Real overlaps: these words are used for both.
  const both = { 委任: 2, sts: 2, 'workload identity': 2, ワークロードアイデンティティ: 2 };
  const owned = {};
  for (const e of entries) for (const k of new Set([e.name, e.name_ja, e.full, ...(e.aliases ?? [])].filter(Boolean).map((k) => k.normalize('NFKC').toLowerCase()))) (owned[k] ??= []).push(e.id);
  for (const [word, ids] of Object.entries(owned)) assert.ok(ids.length <= (both[word] ?? 1), `"${word}" belongs to ${ids.join(' and ')}`);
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

test('the sitemap lists every page in both languages', () => {
  const xml = read('sitemap-0.xml');
  const site = 'https://kanywst.github.io/janusgate/';
  const paths = ['', 'timeline/', 'map/', ...entries.map((e) => `entries/${e.id}/`)];
  const urls = Object.fromEntries(xml.split('<url>').slice(1).map((u) => [/<loc>([^<]+)/.exec(u)[1], u]));
  assert.deepEqual(Object.keys(urls).sort(), paths.flatMap((p) => [site + p, `${site}ja/${p}`]).sort());
  for (const p of paths)
    for (const url of [urls[site + p], urls[`${site}ja/${p}`]]) {
      assert.ok(url.includes(`hreflang="en" href="${site}${p}"`), p);
      assert.ok(url.includes(`hreflang="ja" href="${site}ja/${p}"`), p);
    }
});

test('the token on the home page is real, and its pieces are the claims they stand for', () => {
  const html = read('index.html').split('class="token"')[1].split('</p>')[0].replace(/^[^>]*>/, '');
  const [head, payload, signature] = html.replace(/<[^>]+>/g, '').split('.');
  const key = createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: 'Ld1UAXjUKwSoQblFN0T7QNt5atPMp9uLbvcWdcjclOA', y: 'fb4KxWlLmh6S7LF7w23ST7Cil2VQfChhujxk7Gr-uXA' } });
  assert.ok(verify('sha256', Buffer.from(`${head}.${payload}`), { key, dsaEncoding: 'ieee-p1363' }, Buffer.from(signature, 'base64url')));
  const claims = JSON.parse(Buffer.from(payload, 'base64url'));
  const shown = visible(read('index.html').split('class="answers"')[1]);
  for (const word of [claims.iss, claims.sub, claims.cnf.jkt.slice(0, 8), claims.act.sub, claims.aud, claims.scope, String(claims.exp), claims.jti, signature.slice(0, 8)]) assert.ok(shown.includes(word), word);
  // Where each piece starts and ends in the decoded text, give or take the character that two pieces share.
  const names = { 1: ['iss', 'sub'], 2: ['cnf'], 3: ['act'], 4: ['aud', 'scope'], 5: ['exp', 'jti'] };
  const json = Buffer.from(payload, 'base64url').toString();
  let at = 0;
  for (const [, q, piece] of html.split('.')[1].matchAll(/data-q="(\d)"[^>]*>([^<]+)</g)) {
    const text = json.slice(Math.floor((at * 3) / 4), Math.ceil(((at + piece.length) * 3) / 4));
    for (const name of names[q]) assert.ok(text.includes(`"${name}":`) || text.includes(`${name}":`), `${name} is not in the piece for question ${q}: ${text}`);
    at += piece.length;
  }
  assert.equal(at, payload.length);
});

test('every font the site serves comes with its license', () => {
  const { dependencies } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  for (const name of Object.keys(dependencies).filter((d) => d.startsWith('@fontsource')))
    assert.equal(read(`licenses/${name.split('/')[1]}.txt`), readFileSync(new URL(`../node_modules/${name}/LICENSE`, import.meta.url), 'utf8'), name);
});
