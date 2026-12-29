// A tabela sob o cursor no modo Código.
import { htmlToMarkdown, markdownToHtml } from '@/modules/markdown'
import { clamp } from '@/utils/text'
import type { CellPosition, TableAction } from '../types/editor.types'
import { fenceAt } from './source-fences'
import { applyTableAction } from './table-edit'

export interface SourceTable extends CellPosition {
  lines: string[]
  /** a primeira e a última linha da tabela no documento */
  from: number
  to: number
}

const SEPARATOR = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/
const isTableLine = (line: string | undefined) => !!line?.trim() && line.includes('|')

export function sourceTableAt(source: string, caret: number): SourceTable | null {
  const lines = source.split('\n')
  const current = source.slice(0, caret).split('\n').length - 1
  if (!isTableLine(lines[current]) || fenceAt(source, caret) >= 0) return null
  let from = current
  let to = current
  while (from && isTableLine(lines[from - 1])) from--
  while (isTableLine(lines[to + 1])) to++
  if (!SEPARATOR.test(lines[from + 1] || '')) return null

  const beforeCaret = source.slice(source.lastIndexOf('\n', caret - 1) + 1, caret)
  const bars = (beforeCaret.replace(/\\\|/g, '').match(/\|/g) || []).length
  return {
    lines,
    from,
    to,
    // a linha dos traços não conta
    row: Math.max(0, current - from - (current > from ? 1 : 0)),
    column: Math.max(0, bars - (/^\s*\|/.test(lines[current]) ? 1 : 0)),
  }
}

/** onde começa o texto de uma célula, contado do começo da tabela */
function cellOffset(tableLines: string[], { row, column }: CellPosition) {
  const line = row ? row + 1 : 0
  const start = tableLines.slice(0, line).join('\n').length + (line ? 1 : 0)
  const text = tableLines[line]
  let bars = 0
  for (let i = 0; i < text.length; i++)
    if (text[i] === '|' && text[i - 1] !== '\\' && bars++ === column) return start + i + 2
  return start
}

/** muda a tabela no próprio campo de texto e deixa o cursor na célula certa */
export function applySourceTableAction(field: HTMLTextAreaElement, action: TableAction) {
  const found = sourceTableAt(field.value, field.selectionStart)
  if (!found) return false
  const { lines, from, to } = found
  const box = document.createElement('div')
  box.innerHTML = markdownToHtml(lines.slice(from, to + 1).join('\n'))
  const table = box.querySelector('table')
  if (!table) return false

  const column = clamp(found.column, 0, table.rows[0].cells.length - 1)
  const target = applyTableAction(action, { table, row: found.row, column })
  const isStillThere = !!table.parentNode
  const markdown = isStillThere ? htmlToMarkdown(box).trim() : ''

  const start = lines.slice(0, from).join('\n').length + (from ? 1 : 0)
  const end = lines.slice(0, to + 1).join('\n').length
  field.focus({ preventScroll: true })
  field.setRangeText(markdown, start, end, 'start')
  if (isStillThere) {
    const cell = target as HTMLTableCellElement
    const row = (cell.parentElement as HTMLTableRowElement).rowIndex
    const caret = start + cellOffset(markdown.split('\n'), { row, column: cell.cellIndex })
    field.setSelectionRange(caret, caret)
  }
  return true
}
