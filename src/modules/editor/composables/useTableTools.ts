// As ferramentas que aparecem ao passar o mouse numa tabela: as alças da linha e da coluna, a barra de ações
// que se abre delas e o + depois da última linha e da última coluna.
import { shallowRef } from 'vue'
import { placeCaret } from '../services/selection'
import { applyTableAction, insertColumn, insertRow } from '../services/table-edit'
import {
  cellNear,
  measureCell,
  previewOf,
  type Axis,
  type CellGeometry,
  type Edge,
  type Preview,
} from '../services/table-geometry'
import type { TableAction, TableCell } from '../types/editor.types'
import type { FormatTracker } from './useActiveFormats'
import type { EditorSurface } from './useEditorSurface'
import type { InsertionPoint } from './useInsertionPoint'
import type { VisualDocument } from './useVisualDocument'

export type TableTools = ReturnType<typeof useTableTools>

interface Parts {
  insertion: InsertionPoint
  tracker: FormatTracker
  /** as ferramentas nascem antes do documento, que as avisa quando muda */
  content: () => VisualDocument
}

export function useTableTools({ visual, page }: EditorSurface, { insertion, tracker, content }: Parts) {
  /** a célula sob o mouse e a borda da tabela de que ele está perto */
  const hovered = shallowRef<(TableCell & { edge: Edge }) | null>(null)
  const geometry = shallowRef<CellGeometry | null>(null)
  /** a barra de ações aberta e o ponto em que ela se abriu: ela não anda quando a tabela cresce */
  const openBar = shallowRef<{ axis: Axis; x: number; y: number; at: number } | null>(null)
  const previewed = shallowRef<TableAction | Axis | null>(null)
  const preview = shallowRef<Preview | null>(null)

  function hide() {
    hovered.value = null
    geometry.value = null
    openBar.value = null
    clearPreview()
  }

  function clearPreview() {
    previewed.value = null
    preview.value = null
  }

  /** mede de novo: a tabela pode ter mudado de lugar ou de tamanho */
  function place() {
    if (!hovered.value) return
    const measured = page.value && visual.value?.contains(hovered.value.table) && measureCell(hovered.value, page.value)
    if (!measured) {
      hide()
      return
    }
    preview.value = null
    geometry.value = measured
  }

  function onMouseMove(e: MouseEvent) {
    const target = e.target as Element
    if (!visual.value || target.closest('.tc,.cpy,.pop') || e.buttons) return
    const cell = target.closest<HTMLTableCellElement>('td,th')
    const isInDocument = !!cell && visual.value.contains(cell.closest('table'))
    if (!isInDocument && !hovered.value) return
    const next = cellNear(e, isInDocument ? cell : null, hovered.value)
    if (!next || !visual.value.contains(next.table)) {
      hide()
      return
    }
    const current = hovered.value
    const isSame =
      current?.table === next.table &&
      current.row === next.row &&
      current.column === next.column &&
      current.edge === next.edge
    if (isSame && !openBar.value) return
    hovered.value = next
    place()
    if (openBar.value) {
      openBar.value = null
      clearPreview()
    }
  }

  function showPreview(action: TableAction | Axis | null, cell: TableCell | null) {
    if (!action || !cell || !page.value || !visual.value?.contains(cell.table)) {
      clearPreview()
      return
    }
    const measured = measureCell(cell, page.value)
    if (!measured) return
    previewed.value = action
    preview.value = previewOf(action, cell, measured)
  }

  /** sem uma ação apontada, a barra aberta deixa em destaque a linha ou coluna em que ela mexe */
  function endPreview() {
    showPreview(openBar.value?.axis ?? null, hovered.value)
  }

  function open(axis: Axis) {
    const { row, column } = geometry.value!
    openBar.value = {
      axis,
      x: column.left + column.width / 2,
      y: row.top + row.height / 2,
      at: Date.now(),
    }
    endPreview()
  }

  function closeBar() {
    openBar.value = null
    clearPreview()
  }

  /** muda a tabela, guarda e põe o cursor na célula certa; com keep, as ferramentas seguem nessa célula */
  function edit(table: HTMLTableElement, change: () => HTMLElement, keep?: Omit<TableCell, 'table'> & { edge: Edge }) {
    const target = change()
    insertion.setPane('visual')
    visual.value!.focus({ preventScroll: true })
    placeCaret(target)
    content().decorate()
    content().readBack({ isStep: true })
    if (keep && table.isConnected) {
      hovered.value = {
        table,
        edge: keep.edge,
        row: Math.min(keep.row, table.rows.length - 1),
        column: Math.min(keep.column, table.rows[0].cells.length - 1),
      }
      place()
    } else hide()
    tracker.sync()
  }

  function run(action: TableAction, cell: TableCell, options: { keepsTools?: boolean } = {}) {
    const keep = options.keepsTools ? { row: cell.row, column: cell.column, edge: null } : undefined
    edit(cell.table, () => applyTableAction(action, cell), keep)
  }

  function appendRow() {
    const { table, column } = hovered.value!
    const row = table.rows.length
    edit(table, () => insertRow(table, row), { row, column, edge: 'bottom' })
  }

  function appendColumn() {
    const { table, row } = hovered.value!
    const column = table.rows[0].cells.length
    edit(table, () => insertColumn(table, column), { row, column, edge: 'right' })
  }

  return {
    hovered,
    geometry,
    openBar,
    previewed,
    preview,
    hide,
    place,
    onMouseMove,
    showPreview,
    endPreview,
    open,
    closeBar,
    run,
    appendRow,
    appendColumn,
  }
}
