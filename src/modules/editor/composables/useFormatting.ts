// Os botões da barra que mudam o texto: títulos, negrito, listas, citação e links.
import { t } from '@/config/i18n'
import { nameOf } from '@/utils/path'
import { escapeHtml } from '@/utils/text'
import { decodeUrl, safeUrl } from '@/utils/url'
import { quoteBlocks, renameBlocks, unwrapQuote, wrapLooseText } from '../services/block-format'
import { isIn } from '../services/blocks'
import { holdComments } from '../services/hidden-comments'
import { keepCaretInText, removeCheckboxes, tidyLists } from '../services/lists'
import { getCaret } from '../services/selection'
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

export type Formatting = ReturnType<typeof useFormatting>

export function useFormatting(
  { visual, source }: EditorSurface,
  insertion: InsertionPoint,
  { block, sync }: FormatTracker,
  content: VisualDocument,
) {
  const editor = useEditorStore()

  /** um item de lista vira parágrafo antes de virar outra coisa */
  function leaveList(current: Element | null) {
    const list = current?.closest('li')?.parentElement
    if (list) changeLists(() => run(list.nodeName === 'OL' ? 'insertOrderedList' : 'insertUnorderedList'))
  }

  /** o comando do navegador e o conserto do que ele deixa fora do lugar */
  function changeLists(command: () => void) {
    keepCaretInText(block, () => {
      command()
      tidyLists(visual.value!)
      wrapLooseText(visual.value!)
    })
  }

  function toggleHeading(key: HeadingKey) {
    const current = block()
    if (isIn(current, 'table')) return
    leaveList(current)
    const tag = isIn(current, key) ? 'P' : key.toUpperCase()
    if (!renameBlocks(visual.value!, tag)) run('formatBlock', tag)
  }

  function toggleQuote() {
    const current = block()
    if (isIn(current, 'table')) return
    const quote = current?.closest('blockquote')
    if (quote) unwrapQuote(quote)
    else {
      leaveList(current)
      if (!quoteBlocks(visual.value!)) run('formatBlock', 'BLOCKQUOTE')
    }
  }

  function toggleList(key: ListKey) {
    if (!isIn(block(), 'table')) changeLists(() => runListCommand(key))
  }

  function runListCommand(key: ListKey) {
    const list = block()?.closest('li')?.closest('ul')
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
