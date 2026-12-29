import { nextTick } from 'vue'
import { getCaret, placeCaret } from '../services/selection'
import { useEditorStore } from '../stores/editor.store'
import type { EditorSurface } from './useEditorSurface'
import type { InsertionPoint } from './useInsertionPoint'

/** os textos do documento, sem o que há dentro das figuras */
function textsOf(visual: HTMLElement): Text[] {
  const walker = document.createTreeWalker(visual, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, (node) => {
    if (node.nodeName === 'FIGURE') return NodeFilter.FILTER_REJECT
    return node.nodeType === Node.TEXT_NODE ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP
  })
  const texts: Text[] = []
  while (walker.nextNode()) texts.push(walker.currentNode as Text)
  return texts
}

const joined = (texts: Text[]) => texts.map((text) => text.nodeValue).join('')

/** quantas letras há antes do cursor, sem contar as figuras */
function caretOffset(visual: HTMLElement) {
  const { anchorNode, anchorOffset } = getCaret()
  if (!anchorNode || !visual.contains(anchorNode)) return 0
  const range = document.createRange()
  range.setStart(visual, 0)
  range.setEnd(anchorNode, anchorOffset)
  const before = range.cloneContents()
  before.querySelectorAll('figure').forEach((figure) => figure.remove())
  return before.textContent!.length
}

/** onde termina, no texto novo, a parte que mudou */
function endOfChange(before: string, after: string) {
  let same = 0
  while (
    same < before.length &&
    same < after.length &&
    before[before.length - 1 - same] === after[after.length - 1 - same]
  )
    same++
  return after.length - same
}

function placeCaretAt(texts: Text[], offset: number) {
  let left = offset
  for (const text of texts) {
    if (left <= text.length) {
      placeCaret(text, left)
      return
    }
    left -= text.length
  }
}

export type Undo = ReturnType<typeof useUndo>

/** desfaz e refaz, com o cursor de volta ao lugar da mudança */
export function useUndo({ visual, source }: EditorSurface, insertion: InsertionPoint) {
  const editor = useEditorStore()

  return async function undo(direction: 'undo' | 'redo') {
    const isInSource = insertion.isSourceActive()
    const element = visual.value
    const textBefore = element && joined(textsOf(element))
    const offset = element ? caretOffset(element) : 0

    const change = editor.travel(direction)
    if (!change) return
    await nextTick()

    if (isInSource && source.value) {
      const at = endOfChange(change.before, change.after)
      source.value.focus()
      source.value.setSelectionRange(at, at)
      return
    }
    if (!element) return
    const texts = textsOf(element)
    const textAfter = joined(texts)
    element.focus({ preventScroll: true })
    placeCaretAt(texts, textBefore === textAfter ? offset : endOfChange(textBefore!, textAfter))
  }
}
