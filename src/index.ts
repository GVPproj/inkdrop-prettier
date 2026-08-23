import type { ConfigSchema, Environment, IInkdropPlugin } from '@inkdropapp/types'
import type { EditorView } from '@codemirror/view'
import { CompositeDisposable } from 'event-kit'
import { actions } from 'inkdrop'
import { formatMarkdown } from './format'

const CONFIG_NAME_SPACE = 'inkdrop-prettier'
const CONFIG_KEY_ON_SAVE = 'onSave'

/**
 * Format the whole document in `view`, keeping the caret on the same character.
 * Resolves to `true` if the document was changed.
 */
async function formatEditor(
  view: EditorView,
  tabWidth: number,
  env: Environment,
): Promise<boolean> {
  const before = view.state.doc.toString()
  const cursor = view.state.selection.main.head
  const { formatted, cursorOffset } = await formatMarkdown(before, cursor, tabWidth)
  if (formatted === before) return false
  // The user may have typed while Prettier ran; never overwrite newer text.
  if (view.state.doc.toString() !== before) return false

  view.dispatch({
    changes: { from: 0, to: view.state.doc.length, insert: formatted },
    selection: { anchor: cursorOffset },
    scrollIntoView: true,
  })
  // The core save reads the body from the store, which only picks up editor
  // changes after a debounce; push it synchronously so an immediate save
  // (or note switch) persists the formatted text.
  env.store.dispatch(actions.editingNote.update({ body: formatted }))
  env.store.dispatch(actions.editor.change(true))
  return true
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
    const format = async (): Promise<boolean> => {
      if (!env.isEditorActive()) return false
      const view = env.getActiveEditor()
      if (!view) return false
      const tabWidth = env.config.get<number>('editor.indentUnit') ?? 2
      try {
        return await formatEditor(view, tabWidth, env)
      } catch (e) {
        env.notifications.addError('Prettier: failed to format note', {
          detail: e instanceof Error ? e.message : String(e),
          dismissable: true,
        })
        return false
      }
    }

    // Set while we re-dispatch core:save-note to persist the formatted body,
    // so the re-entrant call does not format (and re-save) again.
    let resaving = false

    this.subscriptions.add(
      env.commands.add(document.body, {
        'prettier:format': () => {
          void format()
        },
      }),
      // Second handler on the same element: runs alongside the core save.
      // There is no pre-save hook in Inkdrop 6 and Prettier 3 is async, so the
      // core save persists the unformatted body first. Once formatting has
      // changed the editor we dispatch core:save-note once more so the
      // formatted body is persisted too, instead of waiting for autosave
      // (which a quick note switch can pre-empt).
      env.commands.add(document.body, {
        'core:save-note': () => {
          if (resaving) return
          if (!env.config.get<boolean>(`${CONFIG_NAME_SPACE}.${CONFIG_KEY_ON_SAVE}`)) return
          void format().then((changed) => {
            if (!changed) return
            resaving = true
            try {
              env.commands.dispatch(document.body, 'core:save-note')
            } finally {
              resaving = false
            }
          })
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
