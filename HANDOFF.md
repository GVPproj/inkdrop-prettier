# Handoff — inkdrop-prettier 2.0.0 (Inkdrop 6 port)

State as of 2026-08-23: the port is done and manually verified in Inkdrop 6
(formatting, caret, viewport, CSP, `onSave` toggle, and the persist test after
the pre-save-hook fix). Build and unit tests pass. Nothing has been pushed or
published yet. Full plan and history: [to-spec.md](./to-spec.md).

## Branches

| Branch | Purpose | Status |
|---|---|---|
| `inkdrop-6` | The fork, to publish as `inkdrop-prettier` | 13 commits on `upstream/master`, not pushed |
| `upstream-v6` | One squashed commit for the PR to `yaeda/inkdrop-prettier` (package name `prettier`, yaeda repo URL, no fork-only docs) | not pushed |

## 1. Push the fork

```sh
git push -u origin inkdrop-6
```

Optionally merge `inkdrop-6` into `master` first if you want the registry
`repository` link to show the v6 code on the default branch.

## 2. Open the upstream PR

```sh
git push -u origin upstream-v6
gh pr create --repo yaeda/inkdrop-prettier --base master --head GVPproj:upstream-v6 \
  --title "Port to Inkdrop 6 (CodeMirror 6, Prettier 3 standalone)" \
  --body-file - <<'BODY'
Ports the plugin to Inkdrop 6. Closes #4.

- `engines.inkdrop` `^6.0.0`; official `ipm init` scaffold (TypeScript `src/` → `lib/` via tsdown)
- CodeMirror 6 `EditorView` API instead of the removed `cm` object
- Prettier 3 standalone + markdown plugin bundled; no runtime deps, no `unsafe-eval`
- Format on Save runs inside the core pre-save callback (`actions.editor.setBeforeSaveCallback`) so the formatted body is what gets persisted — Prettier 3 is async, and a plain second handler on `core:save-note` loses the formatting on a quick note switch
- Unit tests for the format core; CI workflow

Migration guide: https://developers.inkdrop.app/appendix/plugin-migration-from-v5-to-v6
CodeMirror 6 approach follows https://github.com/ejqs/inkdrop6-prettier

Until this lands, the port is published on the registry as `inkdrop-prettier`.
BODY
```

## 3. Publish the fork to the registry

1. Create API keys at https://my.inkdrop.app and run `ipm configure`.
2. On `inkdrop-6`:
   ```sh
   npm ci && npm run build && npm test
   ipm publish --dry-run
   ipm publish            # publishes 2.0.0 and tags v2.0.0
   git push --follow-tags
   ```
3. Verify https://my.inkdrop.app/plugins/inkdrop-prettier and
   `ipm install inkdrop-prettier` on a clean Inkdrop (remove the
   `dev/packages/inkdrop-prettier` symlink first so the dev copy doesn't shadow it).

## Known caveats

- Format on Save depends on `actions.editor.setBeforeSaveCallback`, an
  internal Inkdrop API (single slot shared with the core preview; we wrap and
  restore it). If a future Inkdrop changes it, `prettier:format` still works.
- `proseWrap` is fixed to `preserve`; exposing it and `printWidth` as settings
  is out of scope for 2.0.0.
- `inkdrop-src/` is git-ignored: it is where Inkdrop's `app.asar` was extracted
  to read the save thunk. Don't commit it.
