// O teclado no modo Visual: os atalhos, o que o Enter e o Tab fazem em cada bloco e as marcas do Markdown
// que viram formatação enquanto se escreve.
import { hasModifier } from '@/config/platform'
import { languageNameOf } from '@/modules/markdown'
import { emptyParagraph } from '@/utils/dom'
import { moveCaretAfter } from '../services/blocks'
import { elementAtCaret, getCaret, placeCaret, select, selectContents, textBeforeCaret } from '../services/selection'
import type { MoreOption, TextFormat } from '../types/editor.types'
import type { FormatTracker } from './useActiveFormats'
import type { CodeBlockTools } from './useCodeBlockTools'
import type { EditorSurface } from './useEditorSurface'
import type { Footnotes } from './useFootnotes'
import type { Formatting } from './useFormatting'
import type { Insertions } from './useInsertions'
import type { TableTools } from './useTableTools'
import type { Undo } from './useUndo'
import type { VisualDocument } from './useVisualDocument'

/** no começo de um parágrafo, seguidas de espaço */
const PREFIXES: Record<string, TextFormat> = {
  '#': 'h1',
  '##': 'h2',
  '###': 'h3',
  '-': 'bullets',
  '*': 'bullets',
  '1.': 'numbers',
  '>': 'quote',
  '[]': 'tasks',
}

const INLINE = 'mark,u,ins,sup:not(.fnr),sub,kbd,code'

interface Parts {
  tracker: FormatTracker
  content: VisualDocument
  formatting: Formatting
  insertions: Insertions
  footnotes: Footnotes
  tables: TableTools
  codeBlocks: CodeBlockTools
  undo: Undo
}

export function useVisualKeyboard(
  { visual }: EditorSurface,
  { tracker, content, formatting, insertions, footnotes, tables, codeBlocks, undo }: Parts,
) {
  const { block } = tracker
  const saveStep = () => content.readBack({ isStep: true })

  /** cada função diz se tratou a tecla */
  type Handler = (e: KeyboardEvent, current: HTMLElement) => boolean

  function onShortcut(e: KeyboardEvent) {
    if (!hasModifier(e)) return false
    const key = e.key.toLowerCase()
    if (key === 'z' || key === 'y') undo(key === 'z' && !e.shiftKey ? 'undo' : 'redo')
    else if (key === 'b') formatting.formatVisual('bold')
    else if (key === 'i') formatting.formatVisual('italic')
    else return false
    return true
  }

  const onCaption: Handler = (e, current) => {
    const caption = current.closest('figcaption')
    if (!caption || e.key !== 'Enter') return false
    const figure = caption.closest('figure')!
    let next = figure.nextElementSibling
    if (next?.nodeName !== 'P') {
      next = emptyParagraph()
      figure.after(next)
    }
    visual.value!.focus({ preventScroll: true })
    placeCaret(next!)
    return true
  }

  /** Tab vai para a célula seguinte e Enter para a de baixo; depois da última, nasce uma linha */
  const onCell: Handler = (e, current) => {
    const cell = current.closest<HTMLTableCellElement>('td,th')
    if (!cell || !(e.key === 'Tab' || (e.key === 'Enter' && !e.shiftKey))) return false
    const table = cell.closest('table')!
    const cells = [...table.querySelectorAll<HTMLTableCellElement>('th,td')]
    const step = e.key === 'Tab' ? (e.shiftKey ? -1 : 1) : table.rows[0].cells.length
    const next = cells[cells.indexOf(cell) + step]
    if (next) {
      selectContents(next)
      if (!next.textContent) placeCaret(next)
    } else if (!e.shiftKey) {
      const { cellIndex } = cell
      const row = table.rows.length - 1
      tables.run('row-below', { table, row, column: 0 })
      if (e.key === 'Enter') placeCaret(table.rows[table.rows.length - 1].cells[cellIndex])
    }
    return true
  }

  /** apagar num bloco vazio o desfaz, e o que havia dentro de uma seção fica */
  const onBackspaceInEmpty: Handler = (e, current) => {
    const pre = current.closest('pre')
    const box = pre || current.closest('.cm,blockquote,summary')
    if (e.key !== 'Backspace' || !box || box.textContent!.trim()) return false
    if (pre && box.textContent!.length > 1) return false
    const whole = box.nodeName === 'SUMMARY' ? box.parentElement! : box
    const body = whole.querySelector(':scope>.fbody')
    const left = body?.textContent!.trim() ? [...body.children] : [emptyParagraph()]
    whole.replaceWith(...left)
    placeCaret(left[0])
    content.decorate()
    saveStep()
    return true
  }

  const onCodeBlock: Handler = (e, current) => {
    const pre = current.closest('pre')
    if (!pre) return false
    if (!pre.dataset.fm && e.key === 'Enter' && (hasModifier(e) || e.shiftKey)) {
      moveCaretAfter(pre)
      saveStep()
      return true
    }
    if (e.key !== 'Enter' && e.key !== 'Tab') return false
    const { anchorNode, anchorOffset } = getCaret()
    const rest = document.createRange()
    rest.setStart(anchorNode!, anchorOffset)
    rest.setEnd(pre, pre.childNodes.length)
    // no fim do bloco, uma quebra sozinha não apareceria
    const text = document.createTextNode(e.key === 'Tab' ? '  ' : rest.toString() ? '\n' : '\n\n')
    getCaret().getRangeAt(0).insertNode(text)
    placeCaret(text, e.key === 'Tab' ? 2 : 1)
    content.readBack()
    return true
  }

  const onFoldTitle: Handler = (e, current) => {
    const fold = current.closest('summary')?.closest('details')
    if (!fold) return false
    if (e.key === 'Enter') {
      fold.open = true
      placeCaret(fold.querySelector('.fbody')!.firstElementChild!)
      return true
    }
    // o navegador abriria e fecharia a seção com o espaço
    if (e.key === ' ') return document.execCommand('insertText', false, ' ') || true
    return false
  }

  const onEnterInNote: Handler = (e, current) => {
    if (e.key !== 'Enter' || e.shiftKey) return false
    if (current.closest('.fns')) {
      saveStep()
      footnotes.follow(current.closest<HTMLElement>('p')!.dataset.f!, 'reference')
      return true
    }
    const comment = current.closest('.cm')
    if (!comment) return false
    moveCaretAfter(comment)
    saveStep()
    return true
  }

  /** Enter num parágrafo vazio no fim de uma seção sai dela */
  const onEnterLeavingFold: Handler = (e, current) => {
    const isLast = !current.nextElementSibling && !!current.previousElementSibling
    if (e.key !== 'Enter' || e.shiftKey || current.nodeName !== 'P' || current.textContent!.trim()) return false
    if (!current.closest('.fbody') || !isLast) return false
    const fold = current.closest('details')!
    current.remove()
    moveCaretAfter(fold)
    saveStep()
    return true
  }

  /** ---, ``` e $$ sozinhos num parágrafo viram o bloco que são no Markdown */
  const onEnterAfterMark: Handler = (e, current) => {
    if (e.key !== 'Enter' || e.shiftKey || current.nodeName !== 'P' || current.closest('blockquote,.fns')) return false
    const text = current.textContent!.trim()
    const fence = text.match(/^```(\w*)$/)
    const option: MoreOption | null = /^(---|\*\*\*|___)$/.test(text)
      ? 'divider'
      : fence
        ? 'code-block'
        : text === '$$'
          ? 'formula'
          : null
    if (!option) return false
    current.innerHTML = '<br>'
    placeCaret(current)
    insertions.insertVisualOption(option)
    const language = fence?.[1]
    const pre = language && block()?.closest('pre')
    if (pre) {
      codeBlocks.setLanguage(pre, language, languageNameOf(language))
      placeCaret(pre.querySelector('code')!.firstChild!)
    }
    return true
  }

  /** no fim de um destaque, código ou tecla, a seta e o espaço saem dele */
  const onLeavingInline: Handler = (e) => {
    const tag = elementAtCaret()?.closest(INLINE)
    if (!tag || tag.closest('pre')) return false
    const isSpace = e.key === ' ' && /^(SUP|SUB|KBD)$/.test(tag.nodeName)
    if (e.key !== 'ArrowRight' && !isSpace) return false
    if (textBeforeCaret(tag).length !== tag.textContent!.length) return false
    if (!isSpace && tag.nextSibling?.textContent) return false
    const space = document.createTextNode('\u00a0')
    tag.after(space)
    placeCaret(space, 1)
    content.readBack()
    return true
  }

  const onSpaceAfterPrefix: Handler = (e, current) => {
    if (e.key !== ' ' || !/^(P|DIV)$/.test(current.nodeName) || current.closest('blockquote')) return false
    const { anchorNode, anchorOffset } = getCaret()
    const range = document.createRange()
    range.setStart(current, 0)
    range.setEnd(anchorNode!, anchorOffset)
    const format = PREFIXES[range.toString()]
    if (!format) return false
    select(range)
    document.execCommand('delete')
    formatting.formatVisual(format)
    return true
  }

  const onEnterInQuote: Handler = (e, current) => {
    const quote = current.closest('blockquote')
    if (e.key !== 'Enter' || e.shiftKey || !quote) return false
    const paragraph = emptyParagraph()
    quote.after(paragraph)
    placeCaret(paragraph)
    content.readBack()
    return true
  }

  /** o navegador continua o título na linha de baixo; aqui ela é texto comum */
  const onEnterAfterHeading: Handler = (e, current) => {
    if (e.key === 'Enter' && /^H\d$/.test(current.nodeName))
      setTimeout(() => {
        const next = block()
        if (next && !next.textContent && /^(H\d|DIV)$/.test(next.nodeName))
          document.execCommand('formatBlock', false, 'P')
      })
    return false
  }

  /** a ordem importa: o primeiro que trata a tecla encerra */
  const CARET_HANDLERS: Handler[] = [
    onBackspaceInEmpty,
    onCodeBlock,
    onFoldTitle,
    onEnterInNote,
    onEnterLeavingFold,
    onEnterAfterMark,
    onLeavingInline,
    onSpaceAfterPrefix,
    onEnterInQuote,
    onEnterAfterHeading,
  ]

  function handle(e: KeyboardEvent) {
    if (onShortcut(e)) return true
    const current = block()
    if (!current) return false
    if (onCaption(e, current) || onCell(e, current)) return true
    if (!getCaret().isCollapsed || current.closest('figcaption')) return false
    return CARET_HANDLERS.some((handler) => handler(e, current))
  }

  return function onKeyDown(e: KeyboardEvent) {
    if ((e.target as Element).nodeName !== 'BUTTON' && handle(e)) e.preventDefault()
  }
}
