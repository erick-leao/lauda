// O que a barra mostra como ligado, conforme o lugar do cursor.
import type { CalloutKind } from '@/modules/markdown'
import { blockAtCaret, isIn } from '../services/blocks'
import { INLINE_TAGS, SELECTOR_OF } from '../services/inline-tags'
import { elementAtCaret } from '../services/selection'
import { useEditorStore } from '../stores/editor.store'
import type { ActiveFormats, InlineTag, TableCell } from '../types/editor.types'
import type { EditorSurface } from './useEditorSurface'
import type { InsertionPoint } from './useInsertionPoint'

const isOn = (command: string) => {
  try {
    return document.queryCommandState(command)
  } catch {
    return false
  }
}

export type FormatTracker = ReturnType<typeof useActiveFormats>

export function useActiveFormats({ visual }: EditorSurface, insertion: InsertionPoint) {
  const editor = useEditorStore()
  const block = () => blockAtCaret(visual.value)

  /** a célula onde está o cursor */
  function cellAtCaret(): TableCell | null {
    const cell = block()?.closest<HTMLTableCellElement>('td,th')
    return cell
      ? {
          table: cell.closest('table')!,
          row: (cell.parentElement as HTMLTableRowElement).rowIndex,
          column: cell.cellIndex,
        }
      : null
  }

  function sync() {
    insertion.setPane('visual')
    const current = block()
    const element = elementAtCaret()
    const isInTag = (tag: InlineTag) => !!element && visual.value!.contains(element) && isIn(element, SELECTOR_OF[tag])
    const tags = Object.fromEntries(INLINE_TAGS.map((tag) => [tag, isInTag(tag)])) as Record<InlineTag, boolean>
    const formats: ActiveFormats = {
      ...tags,
      h1: isIn(current, 'h1'),
      h2: isIn(current, 'h2'),
      h3: isIn(current, 'h3'),
      h4: isIn(current, 'h4'),
      h5: isIn(current, 'h5'),
      h6: isIn(current, 'h6'),
      // os títulos já são em negrito
      bold: !isIn(current, 'h1,h2,h3,h4,h5,h6,th') && isOn('bold'),
      italic: isOn('italic'),
      strike: isOn('strikeThrough'),
      code: isIn(element, '.doc code'),
      link: isIn(element, '.doc a'),
      bullets: isIn(current, 'ul:not(.tasks)'),
      numbers: isIn(current, 'ol'),
      tasks: isIn(current, '.tasks'),
      quote: isIn(current, 'blockquote:not([data-c])'),
      table: isIn(current, 'table'),
      callout: (current?.closest('blockquote')?.dataset.c as CalloutKind) || null,
    }
    editor.formats = formats
  }

  return { block, cellAtCaret, sync }
}
