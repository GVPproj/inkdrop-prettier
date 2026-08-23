# Inkdrop Prettier — Context

Glossary for the plugin's domain. Implementation details live in code and ADRs, not here.

## Terms

- **Format**: rewrite the whole active note through Prettier's Markdown formatter, keeping the caret on the same logical character.
- **Format on Save**: running *Format* when the user explicitly saves (Cmd+S / the `core:save-note` command). Never triggered by Inkdrop's continuous autosave.
- **Active Editor**: the CodeMirror 6 editor for the note currently open. Formatting operates on it and only it.
- **Note Body**: the Markdown text of a note. The editor document is the live copy of the Note Body; after a Format they must agree.
