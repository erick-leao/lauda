// Onde ficam a tabela e a célula sob o mouse, medidas a partir da coluna do texto.
import type { TableAction, TableCell } from '../types/editor.types'

export interface Box {
  left: number
  top: number
  width: number
  height: number
}

export interface CellGeometry {
  table: Box
  row: Box
  column: Box
  pageWidth: number
}

/** a distância em volta da tabela em que as ferramentas continuam à vista */
const REACH = { before: 34, after: 24 }
/** perto da borda de baixo ou da direita aparece o + do fim */
const EDGE = 12

export type Edge = 'bottom' | 'right' | null

function boxOf(element: Element, page: DOMRect): Box {
  const { left, top, width, height } = element.getBoundingClientRect()
  return { left: left - page.left, top: top - page.top, width, height }
}

export function measureCell({ table, row, column }: TableCell, page: HTMLElement): CellGeometry | null {
  const rowElement = table.rows[row]
  const columnElement = table.rows[0]?.cells[column]
  if (!rowElement || !columnElement) return null
  const pageRect = page.getBoundingClientRect()
  return {
    table: boxOf(table, pageRect),
    row: boxOf(rowElement, pageRect),
    column: boxOf(columnElement, pageRect),
    pageWidth: pageRect.width,
  }
}

const lastIndexBefore = <T>(items: Iterable<T>, isPast: (item: T) => boolean) => {
  const list = [...items]
  const index = list.findIndex(isPast)
  return index < 0 ? list.length - 1 : index
}

/** a célula que responde ao mouse; em volta da tabela, vale a mais próxima. null: o mouse já está longe */
export function cellNear(
  e: MouseEvent,
  cell: HTMLTableCellElement | null,
  previous: TableCell | null,
): (TableCell & { edge: Edge }) | null {
  let position: TableCell
  if (cell) {
    position = {
      table: cell.closest('table')!,
      row: (cell.parentElement as HTMLTableRowElement).rowIndex,
      column: cell.cellIndex,
    }
  } else {
    if (!previous) return null
    const { table } = previous
    const rect = table.getBoundingClientRect()
    const isFar =
      e.clientX < rect.left - REACH.before ||
      e.clientX > rect.right + REACH.after ||
      e.clientY < rect.top - REACH.before ||
      e.clientY > rect.bottom + REACH.after
    if (isFar) return null
    position = { ...previous }
    if (e.clientX < rect.left)
      position.row = lastIndexBefore(table.rows, (r) => e.clientY < r.getBoundingClientRect().bottom)
    if (e.clientY < rect.top)
      position.column = lastIndexBefore(table.rows[0].cells, (c) => e.clientX < c.getBoundingClientRect().right)
  }
  const { bottom, right } = position.table.getBoundingClientRect()
  const edge = e.clientY > bottom - EDGE ? 'bottom' : e.clientX > right - EDGE ? 'right' : null
  return { table: position.table, row: position.row, column: position.column, edge }
}

export type Axis = 'row' | 'column'

export interface Preview {
  box: Box
  /** os quatro cantos: a área acompanha as bordas redondas da tabela */
  radius: string
  kind: 'line' | 'area' | 'removal'
}

const OUTER_RADIUS = 14
const INNER_RADIUS = 3
const LINE = 3

const corners = (...isInner: boolean[]) =>
  isInner.map((inner) => (inner ? INNER_RADIUS : OUTER_RADIUS) + 'px').join(' ')

/** o que a ação vai fazer: uma linha onde algo entra, uma área sobre o que sai. De um eixo, a linha ou coluna toda */
export function previewOf(action: TableAction | Axis, cell: TableCell, geometry: CellGeometry): Preview {
  const { table, row, column } = geometry
  const line = (box: Box): Preview => ({ box, radius: '3px', kind: 'line' })
  const horizontal = (y: number) => line({ left: table.left, top: y - LINE / 2, width: table.width, height: LINE })
  const vertical = (x: number) => line({ left: x - LINE / 2, top: table.top, width: LINE, height: table.height })
  const area = (box: Box, radius: string): Preview => ({
    box,
    radius,
    kind: action === 'row' || action === 'column' ? 'area' : 'removal',
  })

  switch (action) {
    case 'row-above':
      return horizontal(row.top)
    case 'row-below':
      return horizontal(row.top + row.height)
    case 'column-left':
      return vertical(column.left)
    case 'column-right':
      return vertical(column.left + column.width)
    case 'table-remove':
      return area(table, OUTER_RADIUS + 'px')
    case 'row':
    case 'row-remove': {
      const isFirst = cell.row === 0
      const isLast = cell.row === cell.table.rows.length - 1
      return area({ ...table, top: row.top, height: row.height }, corners(!isFirst, !isFirst, !isLast, !isLast))
    }
    case 'column':
    case 'column-remove': {
      const isFirst = cell.column === 0
      const isLast = cell.column === cell.table.rows[cell.row].cells.length - 1
      return area({ ...table, left: column.left, width: column.width }, corners(!isFirst, !isLast, !isLast, !isFirst))
    }
  }
}
