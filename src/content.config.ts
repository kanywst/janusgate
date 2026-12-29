import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const text = z.string().trim().min(1);
const both = z.strictObject({ en: text, ja: text });
const question = z.number().int().min(1).max(5);
const idPattern = /^[a-z0-9-]+$/;
const id = z.string().regex(idPattern);
// The plain sentence is also used in search results and tooltips, where a link cannot work.
const sentence = z.string().min(1).refine((s) => !s.includes('[['), 'Links do not work in one_line. Put them in why.');

function generateId({ entry }: { entry: string }) {
  const name = entry.replace(/\.yaml$/, '');
  if (!idPattern.test(name)) throw new Error(`${entry}: use only a-z, 0-9 and "-" in the file name.`);
  return name;
}

// One file per entry, both languages in it. The file name is the id.
const entries = defineCollection({
  loader: glob({ base: './src/content/entries', pattern: '*.yaml', generateId }),
  schema: z
    .strictObject({
      name: text,
      name_ja: text.optional(),
      // The words behind an abbreviation. Shown under the title.
      full: text.optional(),
      aliases: z.array(text).default([]),
      // The pages have a section per decade. Add one to eras in src/lib/i18n.ts before widening this.
      year: z.number().int().min(1960).max(2029),
      // What happened in that year.
      year_basis: z.enum(['standardized', 'shipped', 'published', 'first-draft']),
      question,
      status: z.enum(['standard', 'draft', 'product', 'concept', 'historical']),
      // Leave out the group for a draft that no working group has adopted.
      draft: z
        .strictObject({ group: text.optional(), name: text, version: text, date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) })
        .optional(),
      one_line: z.strictObject({ en: sentence, ja: sentence }),
      why: both,
      replaced: z.array(id).default([]),
      replaced_by: z.array(id).default([]),
      builds_on: z.array(id).default([]),
      still_used: both,
      // Set when the entry could have gone under a second question. The note says why it did not.
      also: z.strictObject({ question, note: both }).optional(),
      // Who coined or publishes it, when that is not obvious.
      origin: both.optional(),
      unverified: both.optional(),
      sources: z.array(z.strictObject({ title: text, url: z.url({ protocol: /^https?$/ }) })).min(1),
    })
    .refine((e) => (e.status === 'draft') === Boolean(e.draft), 'A draft needs "status: draft" and a "draft" block with name, version and date.')
    .refine((e) => e.also?.question !== e.question, '"also" must name a different question.'),
});

export const collections = { entries };
