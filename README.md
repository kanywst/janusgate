<img src="public/logo.svg" width="140" alt="">

# janusgate

Look up identity and authorization: what a term means, what forced it into existence, and what came before and after it. It covers people logging in as well as services and AI agents, from the first passwords to WIMSE, AuthZEN and MCP authorization.

The site is in English and Japanese, and has three views of the same data:

- **Glossary**: search by name or abbreviation (OIDC, IdP, PDP, mTLS) and read one page per term.
- **Timeline**: problems and answers in order of year.
- **Map**: every term in one of five columns.

The five columns are the questions a system has to answer when someone asks for something:

| Number | Question |
| --- | --- |
| 1 | Who? |
| 2 | How do they prove it? |
| 3 | On whose behalf? |
| 4 | May they? |
| 5 | Can it be stopped later? |

## Add or correct an entry

Each entry is one file in `src/content/entries`. The file name is its id and its address on the site. Add a file and it appears in search, on the timeline and on the map; no code changes.

```yaml
name: "PKCE"
name_ja: "PKCE" # optional, when the Japanese name differs
aliases: ["Proof Key for Code Exchange", "RFC 7636"]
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

| Field | Rule |
| --- | --- |
| `year_basis` | What happened in that year: `standardized`, `shipped`, `published` or `first-draft` |
| `question` | One number from 1 to 5, never two |
| `also` | For a term that could have gone in a second column: that column's number and a note saying why it did not |
| `status` | `standard`, `draft`, `product`, `concept` or `historical` |
| `draft` | Required for a draft: `group`, `name`, `version` and `date` |
| `replaced`, `replaced_by` | Ids of entries it took over from, or that took over from it |
| `builds_on` | Ids of entries it needed but did not replace |
| `origin` | Who coined the term, when a vendor did |
| `unverified` | Any claim the sources do not support |
| `sources` | At least one primary source: the RFC, the specification, the paper or the original announcement |

Write a link between two entries in one file only. The other page shows it as well.

The build stops on a missing field, a missing source, or a broken link or one to an entry that does not exist. The tests stop on an entry dated before something it builds on.

What goes in an entry:

- Put the plain sentence first and the mechanism after it. Links work in every text field except `one_line`.
- Link every date and claim to a source, or say in `unverified` that it is not verified.
- Label a draft as a draft. Update `version` and `date` when a new version comes out.
- Do not rank or recommend. Do not repeat marketing.

## Work on the site

You need Node.js 22.23.4 or later.

```sh
npm ci
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run ci` | Checks types and content, builds the site and tests the pages |
| `npm run e2e` | Tests search, keyboard, filter, contrast and layout in Chromium; build first |

The browser tests need Chromium once: `npx playwright install chromium`.

A push to `main` runs both and publishes to GitHub Pages. A weekly job checks that the source links still work.

## License

The code is under the [MIT License](LICENSE). The entries are under [CC BY-SA 4.0](LICENSE-CONTENT).
