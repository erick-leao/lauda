// O que a barra põe no documento: tabelas, imagens, diagramas e tudo o que está em "Mais opções".
import { nextTick } from 'vue'
import { t } from '@/config/i18n'
import {
  CALLOUTS,
  calloutBlock,
  diagramFigure,
  emptyTableHtml,
  emptyTableMarkdown,
  formulaFigure,
  imageFigure,
  type CalloutKind,
} from '@/modules/markdown'
import { useAppStore } from '@/stores/app.store'
import { elementFrom, emptyParagraph } from '@/utils/dom'
import { escapeHtml } from '@/utils/text'
import { insertBlock, isIn, moveCaretAfter } from '../services/blocks'
import { INLINE_TAGS, toggleInlineTag } from '../services/inline-tags'
import { getCaret, placeCaret, placeCaretAtEnd, selectContents } from '../services/selection'
import { fenceEndingAfter } from '../services/source-fences'
import { insertSourceBlock, insertSourceOption } from '../services/source-format'
import { useEditorStore } from '../stores/editor.store'
import type { InlineTag, MoreOption } from '../types/editor.types'
import type { FormatTracker } from './useActiveFormats'
import type { EditorSurface } from './useEditorSurface'
import type { Footnotes } from './useFootnotes'
import type { Formatting } from './useFormatting'
import type { FormulaPanel } from './useFormulaPanel'
import type { InsertionPoint } from './useInsertionPoint'
import type { VisualDocument } from './useVisualDocument'

interface Parts {
  insertion: InsertionPoint
  tracker: FormatTracker
  content: VisualDocument
  formatting: Formatting
  footnotes: Footnotes
  formulas: FormulaPanel
}

const isInlineTag = (option: MoreOption): option is InlineTag => (INLINE_TAGS as string[]).includes(option)
const isCallout = (option: MoreOption): option is CalloutKind => option in CALLOUTS

export type Insertions = ReturnType<typeof useInsertions>

export function useInsertions(
  { visual, visualScroller, source, sourceScroller }: EditorSurface,
  { insertion, tracker, content, formatting, footnotes, formulas }: Parts,
) {
  const app = useAppStore()
  const editor = useEditorStore()
  const { block, sync } = tracker

  function drop<T extends HTMLElement = HTMLElement>(html: string): T {
    const element = insertBlock<T>(visual.value!, html)
    content.decorate()
    return element
  }

  function finishStep() {
    content.decorate()
    content.readBack({ isStep: true })
    sync()
  }

  function writeSourceBlock(markdown: string) {
    insertSourceBlock(source.value!, markdown)
    formatting.saveSource()
  }

  // ---- tabela, imagem e diagrama

  function insertTable(rows: number, columns: number) {
    app.popover = null
    if (insertion.isInSource.value) {
      writeSourceBlock(emptyTableMarkdown(rows, columns))
      return
    }
    insertion.restore()
    const table = drop<HTMLTableElement>(emptyTableHtml(rows, columns))
    placeCaret(table.rows[0].cells[0])
    table.scrollIntoView({ block: 'center' })
    content.readBack({ isStep: true })
    sync()
  }

  function insertImage(url: string, caption: string) {
    app.popover = null
    if (insertion.isInSource.value) {
      writeSourceBlock(`![${caption}](${url})`)
      return
    }
    insertion.restore()
    drop(imageFigure(caption, url)).scrollIntoView({ block: 'center' })
    content.readBack({ isStep: true })
  }

  /** o diagrama novo já abre no editor de diagramas */
  async function insertDiagram(template: string) {
    app.popover = null
    if (insertion.isInSource.value) {
      const field = source.value!
      writeSourceBlock('```mermaid\n' + template + '\n```')
      const index = fenceEndingAfter(field.value, field.selectionEnd)
      await nextTick()
      editor.openDiagram(index)
      return
    }
    insertion.restore()
    const figure = drop(diagramFigure(template))
    figure.scrollIntoView({ block: 'center' })
    content.readBack({ isStep: true })
    const index = [...visual.value!.querySelectorAll('.mm')].indexOf(figure)
    await nextTick()
    editor.openDiagram(index)
  }

  // ---- "Mais opções"

  function insertOption(option: MoreOption) {
    app.popover = null
    if (insertion.isInSource.value) {
      insertSourceOption(source.value!, option)
      formatting.saveSource()
      // a nota nova está no fim do documento
      if (option === 'footnote') sourceScroller.value!.scrollTop = sourceScroller.value!.scrollHeight
      return
    }
    insertion.restore()
    insertVisualOption(option)
  }

  /** só rola se o item ficou fora do que está à vista */
  function reveal(element: HTMLElement) {
    const view = visualScroller.value!.getBoundingClientRect()
    const rect = element.getBoundingClientRect()
    if (rect.top < view.top + 60 || rect.bottom > view.bottom - 110) element.scrollIntoView({ block: 'center' })
  }

  function insertVisualOption(option: MoreOption) {
    // figuras não têm texto: o item entra depois delas
    const figure = block()?.closest('figure')
    if (figure) moveCaretAfter(figure)
    const current = block()
    const isInRawText = isIn(current, 'pre,.cm')

    if (isInlineTag(option)) {
      if (isInRawText) return
      toggleInlineTag(visual.value!, option)
      content.readBack({ isStep: true })
      sync()
    } else if (option === 'h4' || option === 'h5' || option === 'h6') formatting.formatVisual(option)
    else if (isCallout(option)) toggleCallout(option)
    else if (option === 'footnote') {
      if (!isInRawText && !isIn(current, '.fns')) footnotes.insert()
    } else if (option === 'formula') insertFormula()
    else if (option === 'inline-formula') {
      if (!isInRawText) insertInlineFormula()
    } else {
      if (option === 'divider') insertLine('<hr>')
      if (option === 'page-break') insertLine('<hr class="pb">')
      if (option === 'code-block') insertCodeBlock()
      if (option === 'comment') insertComment()
      if (option === 'fold') insertFold()
      finishStep()
    }
  }

  const selectedText = () => getCaret().toString().replace(/\n+$/, '')

  function insertLine(html: string) {
    const line = drop(html)
    moveCaretAfter(line)
    reveal(line)
  }

  /** o que estava selecionado vai para dentro do bloco */
  function insertCodeBlock() {
    const current = block()
    const text = selectedText()
    const isWholeBlock = !!current && !!text && current.textContent!.trim() === text.trim() && !isIn(current, 'td,th')
    if (text && !isWholeBlock) getCaret().deleteFromDocument()
    const pre = drop(`<pre><code>${escapeHtml(text)}\n</code></pre>`)
    if (isWholeBlock && current !== pre && current.isConnected) current.remove()
    placeCaret(pre.firstChild!.firstChild!, text.length)
    reveal(pre)
  }

  function insertComment() {
    const text = selectedText()
    if (text) getCaret().deleteFromDocument()
    const comment = drop(`<div class="cm">${escapeHtml(text).replace(/\n+/g, '<br>') || '<br>'}</div>`)
    placeCaretAtEnd(comment)
    reveal(comment)
  }

  /** os blocos selecionados passam para dentro da seção */
  function insertFold() {
    const caret = getCaret()
    const container = block()?.closest('.fbody') || visual.value!
    const range = selectedText() && caret.rangeCount ? caret.getRangeAt(0) : null
    const selected = range
      ? [...container.children].filter((child) => child.className !== 'fns' && range.intersectsNode(child))
      : []
    const last = selected[selected.length - 1]
    if (last) placeCaret(last, last.childNodes.length)

    const fold = drop(
      `<details class="fold" open><summary>${t('Título da seção')}</summary><div class="fbody"></div></details>`,
    )
    const body = fold.lastElementChild!
    body.append(...selected.filter((child) => child.isConnected && !child.contains(fold)))
    if (!body.children.length) body.append(emptyParagraph())
    selectContents(fold.firstElementChild!)
    reveal(fold)
  }

  function insertFormula() {
    const formula = drop(formulaFigure(selectedText().trim()))
    reveal(formula)
    formulas.open(formula, { isNew: true })
  }

  function insertInlineFormula() {
    const source = escapeHtml(selectedText().trim())
    const formula = elementFrom(`<span class="fx" contenteditable="false" data-src="${source}"></span>`)
    const range = getCaret().getRangeAt(0)
    range.deleteContents()
    range.insertNode(formula)
    content.drawFormula(formula)
    formulas.open(formula, { isNew: true })
  }

  // ---- avisos: liga, troca o tipo ou desliga

  function toggleCallout(kind: CalloutKind) {
    const current = block()
    const quote = current?.closest('blockquote')
    if (quote?.dataset.c === kind) unwrapCallout(quote)
    else if (quote) Object.assign(quote.dataset, { c: kind, t: CALLOUTS[kind].name, i: CALLOUTS[kind].mark })
    else if (
      current &&
      /^(P|DIV|H\d)$/.test(current.nodeName) &&
      !isIn(current, '.fns,.cm') &&
      current.textContent!.trim()
    )
      wrapInCallout(current, kind)
    else {
      const callout = drop(calloutBlock(kind, '<p><br></p>'))
      placeCaret(callout.firstElementChild!)
      reveal(callout)
    }
    finishStep()
  }

  function unwrapCallout(quote: HTMLElement) {
    const { anchorNode, anchorOffset } = getCaret()
    const paragraphs = [...quote.childNodes].map((child) => {
      if (/^(P|DIV)$/.test(child.nodeName)) return child
      const paragraph = emptyParagraph()
      paragraph.replaceChildren(child)
      return paragraph
    })
    quote.replaceWith(...paragraphs)
    if (visual.value!.contains(anchorNode)) placeCaret(anchorNode!, anchorOffset)
  }

  function wrapInCallout(current: HTMLElement, kind: CalloutKind) {
    const { anchorNode, anchorOffset } = getCaret()
    const callout = elementFrom(calloutBlock(kind, '<p></p>'))
    const paragraph = callout.firstElementChild!
    paragraph.append(...current.childNodes)
    current.replaceWith(callout)
    if (callout.contains(anchorNode)) placeCaret(anchorNode!, anchorOffset)
    else placeCaretAtEnd(paragraph)
  }

  return { insertTable, insertImage, insertDiagram, insertOption, insertVisualOption }
}
