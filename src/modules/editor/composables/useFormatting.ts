// Os botões da barra que mudam o texto: títulos, negrito, listas, citação e links.
import { t } from '@/config/i18n'
import { inlineToHtml } from '@/modules/markdown'
import { emptyParagraph } from '@/utils/dom'
import { nameOf } from '@/utils/path'
import { escapeHtml } from '@/utils/text'
import { decodeUrl, safeUrl } from '@/utils/url'
import { isIn } from '../services/blocks'
import { holdComments } from '../services/hidden-comments'
import { getCaret, placeCaret } from '../services/selection'
import { formatSource, insertSourceLink } from '../services/source-format'
import { useEditorStore } from '../stores/editor.store'
import type { HeadingKey, ListKey, TextFormat } from '../types/editor.types'
import type { FormatTracker } from './useActiveFormats'
import type { EditorSurface } from './useEditorSurface'
import type { InsertionPoint } from './useInsertionPoint'
import type { VisualDocument } from './useVisualDocument'

const COMMANDS: Partial<Record<TextFormat, string>> = {
  bold: 'bold',
  italic: 'italic',
  strike: 'strikeThrough',
}

const run = (command: string, value?: string) => document.execCommand(command, false, value)

const isHeading = (format: TextFormat): format is HeadingKey => /^h\d$/.test(format)
const isList = (format: TextFormat): format is ListKey => /^(bullets|numbers|tasks)$/.test(format)

const removeCheckboxes = (list: Element) => list.querySelectorAll(':scope>li>input').forEach((box) => box.remove())

export type Formatting = ReturnType<typeof useFormatting>

export function useFormatting(
  { visual, source }: EditorSurface,
  insertion: InsertionPoint,
  { block, sync }: FormatTracker,
  content: VisualDocument,
) {
  const editor = useEditorStore()

  function toggleHeading(key: HeadingKey) {
    const current = block()
    if (isIn(current, 'table')) return
    // dentro de uma lista, sai dela primeiro
    const list = current?.closest('li')?.parentElement
    if (list) run(list.nodeName === 'OL' ? 'insertOrderedList' : 'insertUnorderedList')
    run('formatBlock', isIn(current, key) ? 'P' : key.toUpperCase())
  }

  function toggleQuote() {
    const current = block()
    if (isIn(current, 'table')) return
    const quote = current?.closest('blockquote')
    if (!quote) {
      run('formatBlock', 'BLOCKQUOTE')
      return
    }
    const text = quote.textContent!.trim()
    const paragraph = emptyParagraph()
    if (text) paragraph.innerHTML = inlineToHtml(text)
    quote.replaceWith(paragraph)
    placeCaret(paragraph, paragraph.childNodes.length)
  }

  function toggleList(key: ListKey) {
    const current = block()
    if (isIn(current, 'table')) return
    const list = current?.closest('li')?.closest('ul')
    const isTaskList = list?.className === 'tasks'

    if (key === 'numbers') run('insertOrderedList')
    else if (list && (key === 'tasks') !== isTaskList) {
      if (key === 'tasks') list.className = 'tasks'
      else {
        list.removeAttribute('class')
        removeCheckboxes(list)
      }
    } else {
      if (list) removeCheckboxes(list)
      run('insertUnorderedList')
      const made = key === 'tasks' && block()?.closest('ul')
      if (made) made.className = 'tasks'
    }
    unwrapLists()
  }

  /** o navegador cria a lista dentro do parágrafo; no Markdown ela é um bloco próprio */
  function unwrapLists() {
    visual.value!.querySelectorAll('ul,ol').forEach((list) => {
      const wrapper = list.parentElement!
      // as listas do próprio documento e das seções já estão no lugar
      if (!wrapper.matches('p,div:not(.doc,.fbody,.dg)')) return
      const { startContainer, startOffset } = getCaret().getRangeAt(0)
      wrapper.replaceWith(...wrapper.childNodes)
      placeCaret(startContainer, startOffset)
    })
  }

  function formatVisual(format: TextFormat) {
    insertion.ensureCaret()
    const current = block()
    if (isIn(current, 'figure')) return
    const isBlockFormat = isHeading(format) || isList(format) || format === 'quote'
    if (isBlockFormat && isIn(current, 'summary,.fns,pre')) return
    const putCommentsBack = holdComments(visual.value!)

    if (isHeading(format)) toggleHeading(format)
    else if (isList(format)) toggleList(format)
    else if (format === 'quote') toggleQuote()
    else if (format === 'code') {
      const text = getCaret().toString() || t('código')
      run('insertHTML', `<code>${escapeHtml(text)}</code>&nbsp;`)
    } else run(COMMANDS[format]!)
    putCommentsBack()
    content.readBack({ isStep: true })
    sync()
  }

  function saveSource() {
    editor.save(source.value!.value, { isStep: true })
  }

  function format(key: TextFormat) {
    if (insertion.isSourceActive()) {
      formatSource(source.value!, key)
      saveSource()
    } else formatVisual(key)
  }

  function insertLink(url: string) {
    if (insertion.isInSource.value) {
      insertSourceLink(source.value!, url)
      saveSource()
      return
    }
    insertion.restore()
    if (!isIn(block(), 'figure')) {
      const text = getCaret().toString() || nameOf(decodeUrl(url))
      run('insertHTML', `<a href="${escapeHtml(safeUrl(url))}">${escapeHtml(text)}</a>`)
      content.decorate()
      content.readBack({ isStep: true })
      sync()
    }
  }

  return { format, formatVisual, insertLink, saveSource }
}
