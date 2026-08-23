# Changelog

## 2.0.0 — 2026-08-23

**Breaking:** requires Inkdrop 6.

- Port to the Inkdrop 6 plugin scaffold (TypeScript `src/` bundled to
  `lib/index.js` with tsdown); use `activate(env)` instead of the `inkdrop`
  global.
- Use the CodeMirror 6 editor API: format via a single `view.dispatch()` that
  replaces the document, restores the caret and scrolls it into view.
- Upgrade to Prettier 3 `standalone` + the Markdown plugin, bundled into the
  plugin — no runtime dependencies and no `unsafe-eval` CSP errors.
- `proseWrap` is fixed to `preserve`.
- Format on Save runs inside Inkdrop's pre-save callback so the formatted
  text is what gets persisted (Prettier 3 is async).
- Add unit tests for the formatting core and a CI workflow.

Older releases: https://github.com/yaeda/inkdrop-prettier/releases
