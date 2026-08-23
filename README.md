# inkdrop-prettier

![Inkdrop Plugin Version](https://inkdrop-plugin-badge.vercel.app/api/version/prettier?style=flat) ![Inkdrop Plugin Downloads](https://inkdrop-plugin-badge.vercel.app/api/downloads/prettier?style=flat)

[Prettier](https://prettier.io/) integration for [Inkdrop](https://www.inkdrop.app/) 6.

![inkdrop-prettier demo][demo_gif]

## Installation

```
ipm install prettier
```

Requires Inkdrop 6 or later.

## Commands

- `prettier:format` — format the whole active note with Prettier's Markdown
  formatter. The caret stays on the same character and the viewport does not
  jump.

Bind it in your keymap, e.g.:

```json
{
  "body": {
    "cmd-shift-f": "prettier:format"
  }
}
```

## Settings

### Format on Save

Run `prettier:format` when you save a note explicitly (Cmd+S /
`core:save-note`). Inkdrop's continuous autosave never triggers formatting.

default: `true`

Implementation note: formatting runs inside Inkdrop's pre-save callback
(`actions.editor.setBeforeSaveCallback`) so the formatted text is what gets
written to the database. That callback is an internal, undocumented API; if a
future Inkdrop release changes it, Format on Save may stop working while
`prettier:format` keeps working.

## Formatting options

Prettier runs with `parser: "markdown"`, `proseWrap: "preserve"` and
`tabWidth` taken from Inkdrop's `editor.indentUnit` setting. `proseWrap` and
`printWidth` are fixed for now; exposing them as settings is on the list.

## Inkdrop 6 port

Version 2.0 ports the plugin to the Inkdrop 6 plugin scaffold, CodeMirror 6
and Prettier 3 standalone (bundled, no runtime dependencies), fixing the
`unsafe-eval` CSP error ([#4](https://github.com/yaeda/inkdrop-prettier/issues/4)).
The CodeMirror 6 approach follows [ejqs/inkdrop6-prettier](https://github.com/ejqs/inkdrop6-prettier).

## Development

```
npm install
npm run build      # bundles src/ → lib/index.js
npm test
npm run link       # ipm link --dev, then restart Inkdrop in dev mode
```

## Changelog

See [CHANGELOG.md](./CHANGELOG.md).

## License

[MIT][mit] © [yaeda][author], Graham Van Pelt

[demo_gif]: https://user-images.githubusercontent.com/819673/87314125-bf47b700-c55d-11ea-84ee-5985af7a1a31.gif
[mit]: http://opensource.org/licenses/MIT
[author]: http://github.com/yaeda
[upstream]: https://github.com/yaeda/inkdrop-prettier
