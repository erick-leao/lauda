import { nextTick } from 'vue'
import { caretOffset, endOfChange, placeCaretAt, textOf } from '../services/caret-offset'
import { useEditorStore } from '../stores/editor.store'
import type { EditorSurface } from './useEditorSurface'
import type { InsertionPoint } from './useInsertionPoint'

export type Undo = ReturnType<typeof useUndo>

/** desfaz e refaz, com o cursor de volta ao lugar da mudança */
export function useUndo({ visual, source }: EditorSurface, insertion: InsertionPoint) {
  const editor = useEditorStore()

  return async function undo(direction: 'undo' | 'redo') {
    const isInSource = insertion.isSourceActive()
    const element = visual.value
    const textBefore = element && textOf(element)
    const offset = element ? caretOffset(element) : 0

    const change = await editor.travel(direction)
    if (!change) return
    await nextTick()

    if (isInSource && source.value) {
      const at = endOfChange(change.before, change.after)
      source.value.focus()
      source.value.setSelectionRange(at, at)
      return
    }
    if (!element) return
    const textAfter = textOf(element)
    element.focus({ preventScroll: true })
    placeCaretAt(element, textBefore === textAfter ? offset : endOfChange(textBefore!, textAfter))
  }
}
