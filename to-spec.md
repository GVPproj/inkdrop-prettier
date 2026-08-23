# Implementation plan: inkdrop-prettier for Inkdrop 6

Status: agreed 2026-08-23. Steps 1, 2, 4, 5 done on branch `inkdrop-6`; step 3 done 2026-08-23 — persist test failed, fix applied (see Handoff), **awaiting re-test**; 6–7 not started.
Vocabulary: see [CONTEXT.md](./CONTEXT.md).

## Goal

Make the plugin work on Inkdrop 6, prove it locally, then (1) PR the fix to
upstream `yaeda/inkdrop-prettier` and (2) publish this fork to the registry as
`inkdrop-prettier`.

## Why it broke

- `engines.inkdrop: ^4.x` — Inkdrop 6 refuses to load it.
- Inkdrop 6 replaced CodeMirror 5 with CodeMirror 6. `inkdrop.getActiveEditor()`
  now returns a CM6 `EditorView`; there is no `.cm` object, so every `cm.*` call
  in `lib/inkdrop-prettier.js` fails.
- Prettier 2 as a runtime dep tripped Inkdrop's CSP (`unsafe-eval`, upstream
  issue #4) from 2.4 onward.

Sources: developers.inkdrop.app/appendix/plugin-migration-from-v5-to-v6,
github.com/inkdropapp/types, github.com/ejqs/inkdrop6-prettier (reference port).

## Decisions

| # | Decision |
|---|---|
| 1 | Official `ipm init` scaffold: TypeScript `src/` → tsdown → CommonJS `lib/`. `engines.inkdrop: "^6.0.0"`. Use `activate(env)`, not the `inkdrop` global. |
| 2 | Prettier 3 via `prettier/standalone` + `prettier/plugins/markdown`, bundled into `lib/` (no runtime deps). `formatWithCursor` is async. |
| 3 | Editor I/O is CM6 offsets: read `view.state.doc.toString()` and `view.state.selection.main.head`; write with `view.dispatch({ changes: {from: 0, to: doc.length, insert}, selection: {anchor}, scrollIntoView: true })`. Delete `pos2offset` / `offset2pos`. |
| 4 | Format on Save = explicit `core:save-note` only. Implemented via the core's (undocumented) pre-save hook `actions.editor.setBeforeSaveCallback`, which the `editor.save` thunk awaits *before* reading the body. It is a single slot also used by the core preview, so we wrap the existing callback (re-wrapping via `store.subscribe` if the core resets it) and restore it on deactivate. A `core:save-note` handler sets a flag so the hook formats only on explicit saves, not on autosave / note switch. |
| 5 | Prettier options: `parser: "markdown"`, `proseWrap: "preserve"` (hardcoded — could become a setting later), `tabWidth` from `editor.indentUnit`. Only plugin setting: `onSave` (boolean, default true). |
| 6 | Keep the store dispatch (`actions.editingNote.update({ body })` + `actions.editor.change(true)`) after the CM6 change so the save thunk sees the formatted body immediately. No re-save needed now that formatting runs inside the pre-save hook (decision 4). **Persist test pending re-run.** |
| 7 | Small unit test on the pure format core; CI runs it on push. `release.yml` stays. Publishing is manual. |
| 8 | Registry name `inkdrop-prettier`. README credits ejqs for the CM6 approach and notes: prefer `prettier` if it ever gets a v6 release. |

## Steps

### 1. Scaffold and port
- [x] `ipm init` into a scratch dir; copy its `package.json` scripts, `tsdown.config.ts`, `tsconfig.json` here. (Config landed as `tsdown.config.mjs` — the scaffold ships `.js`, `.mjs` avoids Node's module-type warning.) Keep `name: inkdrop-prettier`, `repository`, `license`, `version` (bump to `2.0.0` — breaking: drops v4/v5).
- [x] `src/index.ts`: `config`, `activate(env)`, `deactivate`, `format(view, opts)`.
  Split the pure part — `formatMarkdown(text, cursorOffset, tabWidth) → { formatted, cursorOffset }` — into `src/format.ts` so it's testable without Inkdrop.
- [x] tsdown: `format: ['cjs']`, never bundle `inkdrop` and `@codemirror/*`; bundle prettier standalone + markdown plugin.
- [x] `files` allowlist in `package.json` (`lib`, `README.md`, `LICENSE.md`); `prepublishOnly: npm run build`.
- [x] Delete `lib/inkdrop-prettier.js`, `yarn.lock`; switch to npm.
- [x] `npm run build` produces `lib/index.js`.

### 2. Link locally
Environment already checked: Node 24.11, `ipm` 1.3.2, Inkdrop 6 installed.
- [x] Remove the stale `~/Library/Application Support/inkdrop/packages/prettier` (old plugin; it would register the same `prettier:format` command).
- [x] `ipm link --dev`, restart Inkdrop in dev mode. (Linked via manual symlink into `dev/packages`; `ipm link` needs an interactive access token.)

### 3. Manual verification (user runs in Inkdrop)
- [x] `prettier:format` on a note with a ragged table + a `*` list: table aligns, `*` becomes `-`, caret stays on the same character, viewport doesn't jump to top. (Mixed markers `*`/`+`/`-` are *separate* lists under CommonMark, so Prettier keeps them apart — not a bug.)
- [x] Cmd+S formats; typing normally (autosave) does not.
- [ ] Persist test for decision 6 (failed once; re-save fix applied): Cmd+S on an unformatted note → switch note *immediately* → switch back → formatted text is what's stored. Also check Cmd+S on an already-formatted note does not save twice / loop.
- [x] Dev console shows no CSP / `unsafe-eval` errors.
- [x] Toggle `onSave` off in preferences → Cmd+S no longer formats.

### 4. Tests and CI
- [x] `src/format.test.ts` (node test runner or vitest, whichever the scaffold favours): table alignment, list normalisation, cursor offset preserved inside and after a reflowed region, empty document (Prettier returns cursor `-1` here; `formatMarkdown` clamps it). Also: `proseWrap` preserved.
- [x] `.github/workflows/ci.yml`: install, build, test on push/PR.

### 5. Docs
- [x] README: install (`ipm install inkdrop-prettier`), settings, command, "why a fork", credit ejqs, note re. upstream `prettier`, note that `proseWrap` is fixed to preserve for now.
- [x] CHANGELOG entry / release notes for 2.0.0.

### 6. Upstream PR
- [ ] Branch from `upstream/master`, cherry-pick the port, open PR on `yaeda/inkdrop-prettier` linking issue #4 and the v6 migration guide.

### 7. Publish (manual)
- [ ] **User:** create API keys at my.inkdrop.app and run `ipm configure`.
- [ ] `ipm publish --dry-run`, then `ipm publish`; `git push --follow-tags`.
- [ ] Verify https://my.inkdrop.app/plugins/inkdrop-prettier and `ipm install inkdrop-prettier` on a clean Inkdrop.

## Handoff (2026-08-23)

Manual verification result: formatting, caret, viewport, CSP, onSave toggle all
OK. **Persist test fails intermittently:** Cmd+S then switching notes
*immediately* can lose the formatting; if the user makes any further edit after
formatting, it persists. Diagnosis: `formatWithCursor` is async, so our
`core:save-note` handler dispatches the CM6 change *after* the core save has
already persisted the unformatted body; the change only reaches the store via
autosave, which a fast note switch can pre-empt.

2026-08-23: options 1 and 2 both failed when the note had a pending edit
before Cmd+S. Root cause, from the bundled `editor.save` thunk (extracted
`app.asar`, `use-dispatch-*.js`): a save while one is in flight for the same
note is dropped (`editor.savingNoteId` guard), and `EDITOR_SAVE_SUCCESS` of
the *first* save clears `editor.changed` — wiping the dirty flag our late
update had set, so the note switch saved nothing.

Real fix: the same thunk does `await editor.beforeSaveCallback?.()` before it
reads `editingNote.body`. `src/index.ts` now wraps that callback (set via
`actions.editor.setBeforeSaveCallback`) and runs the format inside it, gated
on a flag set by our `core:save-note` handler (read after a microtask so
handler order doesn't matter). The formatted body is therefore what the core
save writes; no second save. Caveat: this hook is not in `@inkdropapp/types`
— note it in the README/PR as an internal API.

Next: **user re-runs the persist test** (step 3) in Inkdrop — including:
edit → Cmd+S → switch immediately; Cmd+S on a clean unformatted note; typing
and autosave / note switch must *not* format; `onSave` off. Then ship 6–7.

Also still open: the "Format on Save" handler runs in parallel with core save
regardless; this is inherent to v6 (no pre-save hook) and the fix above only
makes the *second* save carry the formatted body.

## Out of scope
- Exposing `proseWrap` / `printWidth` as settings (noted for later).
- Formatting on autosave or blur.
- Automated publishing from CI.
