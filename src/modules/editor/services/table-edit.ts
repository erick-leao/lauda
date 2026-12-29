// Mudar linhas e colunas de uma tabela do documento.
import { t } from '@/config/i18n'
import { emptyParagraph } from '@/utils/dom'
import type { CellPosition, TableAction, TableCell } from '../types/editor.types'

export interface TableActionInfo {
  name: string
  /** o nome curto, para debaixo do ícone */
  short: string
  isRemoval?: boolean
  /** as três camadas do ícone, num quadro de 24: a tabela que já existe, a faixa que entra ou sai e o sinal nela */
  icon: { table: string; strip: string; sign: string }
}

const roundRect = (x: number, y: number, width: number, height: number, radius: number) => {
  const arc = (dx: number, dy: number) => `a${radius} ${radius} 0 0 1 ${dx} ${dy}`
  return (
    `M${x + radius} ${y}h${width - 2 * radius}${arc(radius, radius)}v${height - 2 * radius}${arc(-radius, radius)}` +
    `h${2 * radius - width}${arc(-radius, -radius)}v${2 * radius - height}${arc(radius, -radius)}z`
  )
}

export const TABLE_ACTIONS: Record<TableAction, TableActionInfo> = {
  'row-above': {
    name: t('Inserir linha acima'),
    short: t('Acima'),
    icon: {
      table: roundRect(3.75, 13.25, 16.5, 7.5, 2) + 'M12 13.25v7.5',
      strip: roundRect(3, 2.5, 18, 7.5, 2.2),
      sign: 'M12 4.25v4M10 6.25h4',
    },
  },
  'row-below': {
    name: t('Inserir linha abaixo'),
    short: t('Abaixo'),
    icon: {
      table: roundRect(3.75, 3.25, 16.5, 7.5, 2) + 'M12 3.25v7.5',
      strip: roundRect(3, 14, 18, 7.5, 2.2),
      sign: 'M12 15.75v4M10 17.75h4',
    },
  },
  'column-left': {
    name: t('Inserir coluna à esquerda'),
    short: t('À esquerda'),
    icon: {
      table: roundRect(13.25, 3.75, 7.5, 16.5, 2) + 'M13.25 12h7.5',
      strip: roundRect(2.5, 3, 7.5, 18, 2.2),
      sign: 'M6.25 10v4M4.25 12h4',
    },
  },
  'column-right': {
    name: t('Inserir coluna à direita'),
    short: t('À direita'),
    icon: {
      table: roundRect(3.25, 3.75, 7.5, 16.5, 2) + 'M3.25 12h7.5',
      strip: roundRect(14, 3, 7.5, 18, 2.2),
      sign: 'M17.75 10v4M15.75 12h4',
    },
  },
  'row-remove': {
    name: t('Remover linha'),
    short: t('Remover'),
    isRemoval: true,
    icon: {
      table: 'M3.75 5.75v-.5a2 2 0 0 1 2-2h12.5a2 2 0 0 1 2 2v.5M3.75 18.25v.5a2 2 0 0 0 2 2h12.5a2 2 0 0 0 2-2v-.5',
      strip: roundRect(3, 8.25, 18, 7.5, 2.2),
      sign: 'M10 12h4',
    },
  },
  'column-remove': {
    name: t('Remover coluna'),
    short: t('Remover'),
    isRemoval: true,
    icon: {
      table: 'M5.75 3.75h-.5a2 2 0 0 0-2 2v12.5a2 2 0 0 0 2 2h.5M18.25 3.75h.5a2 2 0 0 1 2 2v12.5a2 2 0 0 1-2 2h-.5',
      strip: roundRect(8.25, 3, 7.5, 18, 2.2),
      sign: 'M10 12h4',
    },
  },
  'table-remove': {
    name: t('Remover tabela'),
    short: t('Remover tabela'),
    isRemoval: true,
    icon: { table: '', strip: '', sign: '' },
  },
}

export const ROW_ACTIONS: TableAction[] = ['row-above', 'row-below', 'row-remove']
export const COLUMN_ACTIONS: TableAction[] = ['column-left', 'column-right', 'column-remove']

/** uma célula vazia com o alinhamento da vizinha */
function emptyCell(tag: 'td' | 'th', like?: Element) {
  const cell = document.createElement(tag)
  cell.innerHTML = '<br>'
  const align = like?.getAttribute('align')
  if (align) cell.setAttribute('align', align)
  return cell
}

const headerOf = (table: HTMLTableElement) => table.rows[0]

/** a linha 0 é o cabeçalho: inserir em cima dele o empurra para baixo e deixa um novo no lugar */
export function insertRow(table: HTMLTableElement, row: number): HTMLElement {
  const header = headerOf(table)
  const body = table.tBodies[0] || table.createTBody()
  const added = document.createElement('tr')
  for (const cell of header.cells) {
    const copy = emptyCell('td', cell)
    if (!row) {
      copy.replaceChildren(...cell.childNodes)
      cell.innerHTML = '<br>'
    }
    added.append(copy)
  }
  body.insertBefore(added, body.rows[Math.max(1, row) - 1] || null)
  return (row ? added : header).cells[0]
}

export function insertColumn(table: HTMLTableElement, column: number): HTMLElement {
  ;[...table.rows].forEach((row, index) => row.insertBefore(emptyCell(index ? 'td' : 'th'), row.cells[column] || null))
  return headerOf(table).cells[column]
}

function removeRow(table: HTMLTableElement, { row, column }: CellPosition): HTMLElement {
  if (row) table.rows[row].remove()
  else {
    // sem o cabeçalho, a linha seguinte toma o lugar dele
    const next = table.rows[1]
    ;[...headerOf(table).cells].forEach((cell, index) => {
      cell.replaceChildren(...(next.cells[index]?.childNodes ?? []))
      if (!cell.firstChild) cell.innerHTML = '<br>'
    })
    next.remove()
  }
  const { cells } = table.rows[Math.min(row, table.rows.length - 1)]
  return cells[Math.min(column, cells.length - 1)]
}

function removeColumn(table: HTMLTableElement, { row, column }: CellPosition): HTMLElement {
  for (const { cells } of table.rows) cells[column]?.remove()
  const { cells } = table.rows[Math.min(row, table.rows.length - 1)]
  return cells[Math.min(column, headerOf(table).cells.length - 1)]
}

function removeTable(table: HTMLTableElement): HTMLElement {
  const paragraph = emptyParagraph()
  table.replaceWith(paragraph)
  return paragraph
}

/** faz a mudança e devolve onde o cursor deve ficar */
export function applyTableAction(action: TableAction, { table, row, column }: TableCell): HTMLElement {
  const isLastRow = action === 'row-remove' && table.rows.length === 1
  const isLastColumn = action === 'column-remove' && headerOf(table).cells.length === 1
  if (isLastRow || isLastColumn) return removeTable(table)
  switch (action) {
    case 'row-above':
      return insertRow(table, row)
    case 'row-below':
      return insertRow(table, row + 1)
    case 'column-left':
      return insertColumn(table, column)
    case 'column-right':
      return insertColumn(table, column + 1)
    case 'row-remove':
      return removeRow(table, { row, column })
    case 'column-remove':
      return removeColumn(table, { row, column })
    case 'table-remove':
      return removeTable(table)
  }
}
