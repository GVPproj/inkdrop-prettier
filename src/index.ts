import type { ConfigSchema, Environment, IInkdropPlugin } from '@inkdropapp/types'
import type { EditorView } from '@codemirror/view'
import { CompositeDisposable } from 'event-kit'
import { actions } from 'inkdrop'
import { formatMarkdown } from './format'

const CONFIG_NAME_SPACE = 'inkdrop-prettier'
const CONFIG_KEY_ON_SAVE = 'onSave'

type BeforeSaveCallback = () => Promise<void> | void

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
  // Make sure the store sees the new body right away (the core's own
  // editor → store sync may lag), so a save that follows persists it.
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

    // Format on Save works through the core's pre-save hook
    // (`editor.beforeSaveCallback`, awaited by the `editor.save` thunk before it
    // reads the note body). It is a single slot that the core's preview
    // component also uses, so we wrap whatever is there and restore it on
    // deactivate. Formatting only happens when the save was triggered by an
    // explicit `core:save-note` (flag below), not on autosave or note switch.
    let explicitSave = false
    let wrapped: BeforeSaveCallback | undefined
    let inner: BeforeSaveCallback | undefined

    const install = () => {
      const current = env.store.getState().editor?.beforeSaveCallback as BeforeSaveCallback | undefined
      if (current === wrapped) return
      inner = current
      wrapped = async () => {
        // Let the remaining `core:save-note` handlers run (they are dispatched
        // synchronously, in unspecified order) before we read the flag.
        await Promise.resolve()
        const shouldFormat =
          explicitSave && !!env.config.get<boolean>(`${CONFIG_NAME_SPACE}.${CONFIG_KEY_ON_SAVE}`)
        explicitSave = false
        await inner?.()
        if (shouldFormat) await format()
      }
      env.store.dispatch(actions.editor.setBeforeSaveCallback(wrapped))
    }

    // The core re-sets the slot when the editor mounts; re-wrap whenever it changes.
    install()
    const unsubscribe = env.store.subscribe(install)
    this.subscriptions.add({
      dispose: () => {
        unsubscribe()
        if (env.store.getState().editor?.beforeSaveCallback === wrapped) {
          env.store.dispatch(actions.editor.setBeforeSaveCallback(inner))
        }
      },
    })

    this.subscriptions.add(
      env.commands.add(document.body, {
        'prettier:format': () => {
          void format()
        },
        'core:save-note': () => {
          explicitSave = true
          // If the core's save does not run (e.g. read-only note), don't let
          // the flag leak into a later autosave.
          setTimeout(() => {
            explicitSave = false
          }, 0)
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
