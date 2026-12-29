// O painel de tabela da barra: o tamanho de uma tabela nova e, com o cursor numa tabela, o que fazer com ela.
import { computed, reactive, ref, shallowRef, watch } from 'vue'
import { t, tn } from '@/config/i18n'
import { useAppStore } from '@/stores/app.store'
import { clamp } from '@/utils/text'
import { applySourceTableAction, sourceTableAt } from '../services/source-table'
import { useEditorStore } from '../stores/editor.store'
import type { TableAction, TableCell } from '../types/editor.types'
import { useEditorParts } from './useEditor'

export const GRID_SIZE = 10

const STEPS: Record<string, [row: number, column: number]> = {
  ArrowRight: [0, 1],
  ArrowLeft: [0, -1],
  ArrowDown: [1, 0],
  ArrowUp: [-1, 0],
}

export function useTablePopover() {
  const app = useAppStore()
  const editor = useEditorStore()
  const { surface, insertion, tracker, tables, insertions, toolbar } = useEditorParts()

  // ---- a tabela nova

  const first = toolbar.isOpenedByKeyboard.value ? 1 : 0
  const size = reactive({ rows: first, columns: first })

  function setSize(rows: number, columns: number) {
    size.rows = rows
    size.columns = columns
  }

  /** anda na grade com as setas; devolve a posição do quadrado que recebe o foco */
  function moveSize(key: string) {
    const step = STEPS[key]
    if (!step) return null
    setSize(clamp(size.rows + step[0], 1, GRID_SIZE), clamp(size.columns + step[1], 1, GRID_SIZE))
    return (size.rows - 1) * GRID_SIZE + size.columns - 1
  }

  const insert = (rows: number, columns: number) => insertions.insertTable(rows, columns)

  // ---- a tabela onde está o cursor

  const cell = shallowRef<TableCell | null>(null)
  const isInSourceTable = ref(false)

  function findTable() {
    if (insertion.isInSource.value) {
      const field = surface.source.value
      isInSourceTable.value = !!field && !!sourceTableAt(field.value, field.selectionStart)
    } else cell.value = editor.formats.table ? (tracker.cellAtCaret() ?? cell.value) : null
  }
  findTable()
  watch(() => editor.formats, findTable)

  const isInTable = computed(() => !!cell.value || isInSourceTable.value)

  const sizeLabel = computed(() => {
    if (!size.rows) return isInTable.value ? t('Nova tabela') : t('Escolha o tamanho')
    const rows = tn(size.rows, '{0} linha', '{0} linhas')
    return `${rows} × ${tn(size.columns, '{0} coluna', '{0} colunas')}`
  })

  function runInSource(action: TableAction) {
    const field = surface.source.value!
    if (applySourceTableAction(field, action)) editor.save(field.value, { isStep: true })
    findTable()
  }

  function run(action: TableAction) {
    if (isInSourceTable.value) {
      runInSource(action)
      return
    }
    if (!cell.value) return
    if (surface.visual.value!.contains(cell.value.table)) tables.run(action, cell.value)
    if (action === 'table-remove') {
      cell.value = null
      app.popover = null
    } else cell.value = tracker.cellAtCaret()
    tables.showPreview(action, cell.value)
  }

  const preview = (action: TableAction) => tables.showPreview(action, cell.value)

  return { size, setSize, moveSize, sizeLabel, insert, isInTable, run, preview }
}
