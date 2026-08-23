import type { ConfigSchema, Environment, IInkdropPlugin } from '@inkdropapp/types'
import type { EditorView } from '@codemirror/view'
import { CompositeDisposable } from 'event-kit'
import { formatMarkdown } from './format'

const CONFIG_NAME_SPACE = 'inkdrop-prettier'
const CONFIG_KEY_ON_SAVE = 'onSave'

/** Format the whole document in `view`, keeping the caret on the same character. */
async function formatEditor(view: EditorView, tabWidth: number): Promise<void> {
  const before = view.state.doc.toString()
  const cursor = view.state.selection.main.head
  const { formatted, cursorOffset } = await formatMarkdown(before, cursor, tabWidth)
  if (formatted === before) return
  // The user may have typed while Prettier ran; never overwrite newer text.
  if (view.state.doc.toString() !== before) return

  view.dispatch({
    changes: { from: 0, to: view.state.doc.length, insert: formatted },
    selection: { anchor: cursorOffset },
    scrollIntoView: true,
  })
}

class PrettierPlugin implements IInkdropPlugin {
  config: Record<string, ConfigSchema> = {
    [CONFIG_KEY_ON_SAVE]: {
      title: 'Format on Save',
      description: 'Run Prettier when you save a note explicitly (core:save-note).',
      type: 'boolean',
      default: true,
    },
  }

  private subscriptions = new CompositeDisposable()

  activate(env: Environment) {
    const format = async () => {
      if (!env.isEditorActive()) return
      const view = env.getActiveEditor()
      if (!view) return
      const tabWidth = env.config.get<number>('editor.indentUnit') ?? 2
      try {
        await formatEditor(view, tabWidth)
      } catch (e) {
        env.notifications.addError('Prettier: failed to format note', {
          detail: e instanceof Error ? e.message : String(e),
          dismissable: true,
        })
      }
    }

    this.subscriptions.add(
      env.commands.add(document.body, {
        'prettier:format': () => {
          void format()
        },
      }),
      // Second handler on the same element: runs alongside the core save.
      // There is no pre-save hook in Inkdrop 6, so the core save persists the
      // unformatted body first; the formatted text is picked up by the next
      // autosave (see the persist test in to-spec.md).
      env.commands.add(document.body, {
        'core:save-note': () => {
          if (env.config.get<boolean>(`${CONFIG_NAME_SPACE}.${CONFIG_KEY_ON_SAVE}`)) {
            void format()
          }
        },
      }),
    )
  }

  deactivate() {
    this.subscriptions.dispose()
    this.subscriptions = new CompositeDisposable()
  }
}

export default new PrettierPlugin()
