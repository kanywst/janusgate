import { getCollection, type CollectionEntry } from 'astro:content';
import { fold } from './fold';
import { link, type Lang } from './i18n';

type Data = CollectionEntry<'entries'>['data'];
type Relation = 'replaced' | 'replacedBy' | 'base' | 'next';

export interface Entry {
  id: string;
  name: string;
  /** What the abbreviation stands for, unless the name already says it. */
  full?: string;
  data: Data;
  /** Names and abbreviations in both languages, folded and separated by "|". */
  keys: string;
  /** The plain sentence in both languages, folded. */
  text: string;
  aliases: string[];
  before: { entry: Entry; relation: Relation }[];
  after: { entry: Entry; relation: Relation }[];
  beside: Entry[];
  era: number;
}

const eraOf = (year: number) => (year < 1990 ? 0 : year < 2000 ? 1 : year < 2010 ? 2 : year < 2020 ? 3 : 4);
const japanese = /[\u3040-\u30ff\u3400-\u9fff]/;

async function build(lang: Lang): Promise<Entry[]> {
  const all = (await getCollection('entries')).map(({ id, data }): Entry => {
    const name = (lang === 'ja' && data.name_ja) || data.name;
    const full = data.full && !fold(name).includes(fold(data.full)) ? data.full : undefined;
    const shown = [name, full ?? ''].map(fold);
    return {
      id,
      name,
      full,
      data,
      keys: [data.name, data.name_ja ?? '', data.full ?? '', id.replaceAll('-', ' '), ...data.aliases].filter(Boolean).map(fold).join('|'),
      text: fold(`${data.one_line.en} ${data.one_line.ja}`),
      aliases: [data.name, ...data.aliases].filter((a) => !shown.includes(fold(a)) && (lang === 'ja' || !japanese.test(a))),
      before: [],
      after: [],
      beside: [],
      era: eraOf(data.year),
    };
  });
  all.sort((a, b) => a.data.year - b.data.year || a.data.name.localeCompare(b.data.name, 'en'));
  const byId = new Map(all.map((e) => [e.id, e]));
  const get = (from: string, id: string) => {
    const found = byId.get(id);
    if (!found) throw new Error(`${from}.yaml names "${id}", but there is no ${id}.yaml.`);
    if (id === from) throw new Error(`${from}.yaml names itself.`);
    return found;
  };

  // A link is written once, in either file. The other side is filled in here.
  const connect = (old: Entry, now: Entry, replaced: boolean) => {
    if (now.before.some((r) => r.entry === old)) return;
    if (old.before.some((r) => r.entry === now)) throw new Error(`${old.id} and ${now.id} each claim to come after the other.`);
    now.before.push({ entry: old, relation: replaced ? 'replaced' : 'base' });
    old.after.push({ entry: now, relation: replaced ? 'replacedBy' : 'next' });
  };
  for (const e of all) {
    for (const id of e.data.replaced) connect(get(e.id, id), e, true);
    for (const id of e.data.replaced_by) connect(e, get(e.id, id), true);
  }
  for (const e of all) for (const id of e.data.builds_on) connect(get(e.id, id), e, false);

  // Within one year, what came first in the chain goes first.
  const ordered: Entry[] = [];
  const place = (e: Entry, path: Entry[] = []) => {
    if (ordered.includes(e)) return;
    if (path.includes(e)) throw new Error(`These entries each claim to come after the next: ${[...path, e].map((x) => x.id).join(', ')}`);
    for (const { entry } of e.before) if (entry.data.year === e.data.year) place(entry, [...path, e]);
    ordered.push(e);
  };
  all.forEach((e) => place(e));

  for (const e of all) {
    const listed = new Set([e, ...e.before.map((r) => r.entry), ...e.after.map((r) => r.entry)]);
    e.before.sort((a, b) => a.entry.data.year - b.entry.data.year);
    e.after.sort((a, b) => a.entry.data.year - b.entry.data.year);
    e.beside = all
      .filter((o) => o.data.question === e.data.question && !listed.has(o))
      .sort((a, b) => Math.abs(a.data.year - e.data.year) - Math.abs(b.data.year - e.data.year))
      .slice(0, 5)
      .sort((a, b) => a.data.year - b.data.year);
  }
  return ordered;
}

const cache = new Map<Lang, Promise<Entry[]>>();
export const getEntries = (lang: Lang) => {
  if (!cache.has(lang)) cache.set(lang, build(lang));
  return cache.get(lang)!;
};

const escape = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const curly = (text: string) =>
  text.replace(/(^|[\s([|—‘])"/g, '$1“').replace(/"/g, '”').replace(/(^|[\s([|—“])'/g, '$1‘').replace(/'/g, '’');

/** Turns [[id]] and [[id|words]] into links, and escapes everything else. */
export function rich(text: string, lang: Lang, entries: Entry[]) {
  const html = escape(lang === 'en' ? curly(text) : text).replace(/\[\[([^\]|]*)(?:\|([^\]]+))?\]\]/g, (_, id: string, words?: string) => {
    const target = entries.find((e) => e.id === id);
    if (!target) throw new Error(`[[${id}]] does not match any entry.`);
    return `<a href="${link(lang, `entries/${id}/`)}">${words ?? escape(target.name)}</a>`;
  });
  if (/\[\[|\]\]/.test(html)) throw new Error(`Broken link in: ${text}`);
  return html;
}
