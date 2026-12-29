// Onde o próximo item da barra entra. Os painéis tiram o foco do texto, então o lugar é guardado antes de abri-los.
import { ref } from 'vue'
import { useEditorStore } from '../stores/editor.store'
import type { Pane } from '../types/editor.types'
import { lastBlockOf, visibleBlocksOf } from '../services/blocks'
import { getCaret, placeCaretAtEnd, select } from '../services/selection'
import type { EditorSurface } from './useEditorSurface'

export type InsertionPoint = ReturnType<typeof useInsertionPoint>

export function useInsertionPoint({ visual, visualScroller, source }: EditorSurface) {
  const editor = useEditorStore()
  /** o lado em que a pessoa mexeu por último, quando os dois estão abertos */
  let lastPane: Pane | null = null
  /** o próximo item vai para o Markdown, e não para o texto pronto */
  const isInSource = ref(false)
  let savedRange: Range | null = null

  function setPane(pane: Pane | null) {
    lastPane = pane
  }

  const isSourceActive = () =>
    !!source.value &&
    (!visual.value || document.activeElement === source.value || (editor.mode === 'split' && lastPane === 'source'))

  function remember() {
    const caret = getCaret()
    isInSource.value = isSourceActive()
    savedRange =
      !isInSource.value && caret.rangeCount && visual.value!.contains(caret.anchorNode)
        ? caret.getRangeAt(0).cloneRange()
        : null
  }

  /** o que foi colado ou solto entra no modo Visual, no lugar indicado */
  function set(range: Range | null) {
    isInSource.value = false
    savedRange = range
  }

  /** sem cursor no texto, o item entra perto do meio do que está na tela */
  function middleOfScreen() {
    const rect = visualScroller.value!.getBoundingClientRect()
    const middle = rect.top + rect.height / 2
    const block = visibleBlocksOf(visual.value!)
      .filter((child) => child.getBoundingClientRect().top < middle)
      .pop()
    if (!block) return null
    const range = document.createRange()
    range.selectNodeContents(block)
    range.collapse(false)
    return range
  }

  /** devolve o foco e o cursor ao texto */
  function restore() {
    const element = visual.value!
    if (!savedRange && !element.contains(getCaret().anchorNode)) savedRange = middleOfScreen()
    element.focus({ preventScroll: true })
    if (savedRange && element.contains(savedRange.startContainer)) select(savedRange)
    savedRange = null
    ensureCaret()
  }

  /** se o cursor está fora do texto, vai para o fim dele */
  function ensureCaret() {
    const element = visual.value!
    const { rangeCount, anchorNode } = getCaret()
    if (rangeCount && element.contains(anchorNode) && anchorNode !== element) return
    element.focus({ preventScroll: true })
    placeCaretAtEnd(lastBlockOf(element))
  }

  return { isInSource, setPane, isSourceActive, remember, set, restore, ensureCaret }
}
