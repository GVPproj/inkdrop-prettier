# Changelog

## 2.0.0 — 2026-08-23

**Breaking:** requires Inkdrop 6. Published under the new registry name
`inkdrop-prettier` (the upstream `prettier` package stays on 1.x).

- Port to the Inkdrop 6 plugin scaffold (TypeScript `src/` bundled to
  `lib/index.js` with tsdown); use `activate(env)` instead of the `inkdrop`
  global.
- Use the CodeMirror 6 editor API: format via a single `view.dispatch()` that
  replaces the document, restores the caret and scrolls it into view.
- Upgrade to Prettier 3 `standalone` + the Markdown plugin, bundled into the
  plugin — no runtime dependencies and no `unsafe-eval` CSP errors.
- `proseWrap` is fixed to `preserve`.
- Setting namespace is now `inkdrop-prettier.onSave`.
- Add unit tests for the formatting core and a CI workflow.

Older releases: https://github.com/yaeda/inkdrop-prettier/releases
