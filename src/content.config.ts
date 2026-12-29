import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const both = z.strictObject({ en: z.string().min(1), ja: z.string().min(1) });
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
      name: z.string(),
      name_ja: z.string().optional(),
      aliases: z.array(z.string()).default([]),
      year: z.number().int().min(1950).max(2100),
      // What happened in that year.
      year_basis: z.enum(['standardized', 'shipped', 'published', 'first-draft']),
      question,
      status: z.enum(['standard', 'draft', 'product', 'concept', 'historical']),
      draft: z
        .strictObject({ group: z.string(), name: z.string(), version: z.string(), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) })
        .optional(),
      one_line: z.strictObject({ en: sentence, ja: sentence }),
      why: both,
      replaced: z.array(id).default([]),
      replaced_by: z.array(id).default([]),
      builds_on: z.array(id).default([]),
      still_used: both,
      // Set when the entry could have gone in a second column. The note says why it did not.
      also: z.strictObject({ question, note: both }).optional(),
      // Who coined or publishes it, when that is not obvious.
      origin: both.optional(),
      unverified: both.optional(),
      sources: z.array(z.strictObject({ title: z.string(), url: z.url({ protocol: /^https?$/ }) })).min(1),
    })
    .refine((e) => (e.status === 'draft') === Boolean(e.draft), 'A draft needs "status: draft" and a "draft" block with group, name, version and date.')
    .refine((e) => e.also?.question !== e.question, '"also" must name a different question.'),
});

export const collections = { entries };
