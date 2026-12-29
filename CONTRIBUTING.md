# Contributing

Each entry is one file in `src/content/entries`. The file name is its id and its address on the site. The name must end in `.yaml`. Add a file and it appears in search, on the timeline and on the map; no code changes.

```yaml
name: "PKCE"
full: "Proof Key for Code Exchange" # optional, for an abbreviation
aliases: ["code_verifier", "RFC 7636"]
year: 2015
year_basis: standardized
question: 2
status: standard
one_line:
  en: "One plain sentence. No abbreviation the reader has not met."
  ja: "普通の言葉で1文。"
why:
  en: "Start from what someone was doing by hand, or what went wrong. Link other entries as [[oauth-2]] or [[password|a password]]."
  ja: "人が手でしていたこと、または起きた問題から書き始める。"
builds_on: [oauth-2]
still_used:
  en: "Where a reader meets it today."
  ja: "今どこで出会うか。"
sources:
  - title: "RFC 7636, Proof Key for Code Exchange (2015)"
    url: https://www.rfc-editor.org/rfc/rfc7636
```

Some entries need more. These fields take text in both languages, and `version` and `date` need quotes:

```yaml
status: draft
draft:
  group: "IETF OAuth" # optional, when a working group has adopted it
  name: "draft-ietf-oauth-example"
  version: "06"
  date: "2026-10-31"
also:
  question: 4
  note:
    en: "Why it is not under that question."
    ja: "その問いに入れなかった理由。"
origin:
  en: "Which vendor coined the term."
  ja: "どの企業が作った言葉か。"
unverified:
  en: "What the sources do not support."
  ja: "出典で確かめられなかったこと。"
```

| Field | Rule |
| --- | --- |
| `name_ja` | Optional, when the Japanese name differs. Use what engineers in Japan say, often the English abbreviation (`ReBAC`), and put translations in `aliases` |
| `full` | Optional: the words behind an abbreviation, shown under the title |
| `year` | From 1960 to 2029, because the pages have one section per decade |
| `year_basis` | What happened in that year: `standardized`, `shipped`, `published` or `first-draft` |
| `question` | One number from 1 to 5, never two |
| `also` | For a term that could have gone under a second question: that number and a note saying why it did not |
| `status` | `standard`, `draft`, `product`, `concept` or `historical` |
| `draft` | Required for a draft: `name`, `version` and `date`, and `group` when a working group has adopted it. An Internet-Draft must also be one of the `sources` |
| `replaced`, `replaced_by` | Ids of entries it took over from, or that took over from it |
| `builds_on` | Ids of earlier entries it needed or reacted to, but did not replace |
| `origin` | Who coined the term, when a vendor did |
| `unverified` | Any claim the sources do not support |
| `sources` | At least one primary source: the RFC, the specification, the paper or the original announcement |

The numbers for `question` and `also`:

| Number | Question |
| --- | --- |
| 1 | Who? |
| 2 | How do they prove it? |
| 3 | On whose behalf? |
| 4 | May they? |
| 5 | Can it be stopped later? |

Write a link between two entries in one file only. The other page shows it as well.

The build stops on a missing field, a missing source, or a broken link or one to an entry that does not exist. The tests stop on an entry dated before something it builds on, except when one of the two is a draft, and on a name or alias that another entry already has.

## What goes in an entry

- Put the plain sentence first and the mechanism after it. Links work in every text field except `one_line`.
- Link every date and claim to a source, or say in `unverified` that it is not verified.
- Label a draft as a draft. Update `version` and `date` when a new version comes out.
- Do not rank or recommend. Do not repeat marketing.
