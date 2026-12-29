// O painel que se abre embaixo de uma fórmula para escrevê-la em LaTeX.
import { reactive, watch } from 'vue'
import { useAppStore } from '@/stores/app.store'
import { clamp } from '@/utils/text'
import { moveCaretAfter, replaceWithParagraph } from '../services/blocks'
import { placeCaret } from '../services/selection'
import type { EditorSurface } from './useEditorSurface'
import type { VisualDocument } from './useVisualDocument'

const MAX_WIDTH = 380
/** a altura do painel e a da barra de formatação, para caber entre elas */
const BLOCK_PANEL_SPACE = 160
const INLINE_PANEL_SPACE = 116
const TOOLBAR_SPACE = 84

export type FormulaPanel = ReturnType<typeof useFormulaPanel>

export function useFormulaPanel(
  { visual, visualScroller, page }: EditorSurface,
  content: VisualDocument,
  hooks: { onOpen: () => void },
) {
  const app = useAppStore()
  const panel = reactive({ isBlock: false, source: '', x: 0, y: 0, width: 0 })
  let formula: HTMLElement | null = null
  let original = ''
  /** a pessoa terminou de escrever: o cursor volta para o texto, depois da fórmula */
  let isAccepted = false

  function makeRoom(rect: DOMRect) {
    const scroller = visualScroller.value
    if (!scroller) return
    const needed = panel.isBlock ? BLOCK_PANEL_SPACE : INLINE_PANEL_SPACE
    const hidden = rect.bottom + needed - (scroller.getBoundingClientRect().bottom - TOOLBAR_SPACE)
    if (hidden > 0) scroller.scrollTop += hidden
  }

  function open(element: HTMLElement, { isNew = false } = {}) {
    hooks.onOpen()
    formula = element
    original = isNew ? '' : element.dataset.src!
    const pageRect = page.value!.getBoundingClientRect()
    const rect = element.getBoundingClientRect()
    panel.isBlock = element.nodeName === 'FIGURE'
    panel.source = element.dataset.src!
    panel.width = Math.min(MAX_WIDTH, pageRect.width - 16)
    panel.x = clamp(rect.left + rect.width / 2 - pageRect.left - panel.width / 2, 8, pageRect.width - panel.width - 8)
    panel.y = rect.bottom - pageRect.top + 8
    makeRoom(rect)
    app.popover = 'formula'
  }

  function change(source: string) {
    if (!formula?.isConnected) return
    // uma linha em branco fecharia o bloco, e um $ fecharia a fórmula na linha
    formula.dataset.src = panel.isBlock ? source.replace(/\n{2,}/g, '\n') : source.replace(/[\n$]/g, ' ').trim()
    content.drawFormula(formula)
    content.readBack()
  }

  function accept() {
    isAccepted = true
    app.popover = null
  }

  function cancel() {
    if (formula) {
      formula.dataset.src = original
      content.drawFormula(formula)
    }
    app.popover = null
  }

  function moveCaretAfterInline(element: HTMLElement) {
    let next = element.nextSibling
    if (next?.nodeType !== Node.TEXT_NODE || !(next as Text).length) {
      next = document.createTextNode('\u00a0')
      element.after(next)
    }
    placeCaret(next, /^[\s\u00a0]/.test(next.nodeValue!) ? 1 : 0)
  }

  /** uma fórmula que ficou vazia some do texto */
  function finish() {
    const element = formula
    const wasAccepted = isAccepted
    formula = null
    isAccepted = false
    if (!element?.isConnected) return
    if (!element.dataset.src!.trim()) {
      if (panel.isBlock) replaceWithParagraph(element)
      else element.remove()
    } else if (wasAccepted) {
      visual.value!.focus({ preventScroll: true })
      if (panel.isBlock) moveCaretAfter(element)
      else moveCaretAfterInline(element)
    }
    content.readBack({ isStep: true })
  }

  watch(
    () => app.popover,
    (popover) => {
      if (popover !== 'formula' && formula) finish()
    },
    { flush: 'post' },
  )

  return { panel, open, change, accept, cancel }
}
