<img src="public/logo.svg" width="140" alt="">

# janusgate

janusgate is a reference site for identity and authorization terms: what each one means, what problem led to it, and what came before and after it. It covers people logging in, services and AI agents, from the first passwords to WIMSE, AuthZEN and MCP authorization.

**Site: <https://kanywst.github.io/janusgate/>** (English and Japanese)

You can search the terms by name or abbreviation (OIDC, IdP, PDP, mTLS), read them on a timeline, or follow the lines between them on a map. Each term answers one of five questions: who is asking, how they prove it, on whose behalf they act, whether they may, and whether it can be stopped later.

Every entry links to its sources and says so when a claim is not verified. To report a mistake, open an [issue](https://github.com/kanywst/janusgate/issues). To add or correct an entry, see [CONTRIBUTING.md](CONTRIBUTING.md); each entry is one YAML file in `src/content/entries`.

## Work on the site

You need Node.js 22.23.4 or later.

```sh
npm ci
npm run dev
npm run ci                       # types, content, build and page tests
npx playwright install chromium  # once, for the browser tests
npm run e2e                      # search, keyboard, filter, contrast and layout; build first
```

A push to `main` runs both and publishes to GitHub Pages. A weekly job checks that the source links still work.

## License

The code is under the [MIT License](LICENSE). The entries are under [CC BY-SA 4.0](LICENSE-CONTENT). Neither covers the logo and the preview images; please ask before reusing them. The fonts, Schibsted Grotesk, LINE Seed JP and Commit Mono, are under the SIL Open Font License 1.1; the site serves their licenses from [`public/licenses`](public/licenses).
