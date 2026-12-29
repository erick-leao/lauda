import { ref } from 'vue'
import { useAppStore } from '@/stores/app.store'
import { fenceAt } from '../services/source-fences'
import { useEditorStore } from '../stores/editor.store'
import type { PanelTool, TextFormat, Tool } from '../types/editor.types'
import type { EditorSurface } from './useEditorSurface'
import type { Formatting } from './useFormatting'
import type { InsertionPoint } from './useInsertionPoint'
import type { LinkField } from './useLinkField'

const PANELS: Tool[] = ['table', 'image', 'diagram', 'more']
const isPanel = (tool: Tool): tool is PanelTool => PANELS.includes(tool)

interface Parts {
  insertion: InsertionPoint
  formatting: Formatting
  links: LinkField
}

export function useToolbar({ source }: EditorSurface, { insertion, formatting, links }: Parts) {
  const app = useAppStore()
  const editor = useEditorStore()
  /** o painel foi aberto pelo teclado: o foco vai para dentro dele */
  const isOpenedByKeyboard = ref(false)

  function openPanel(tool: PanelTool, e: MouseEvent) {
    // com o cursor num diagrama, o botão edita esse diagrama em vez de criar outro
    const field = source.value
    const fence = insertion.isInSource.value && field ? fenceAt(field.value, field.selectionStart) : -1
    if (tool === 'diagram' && fence >= 0) {
      editor.openDiagram(fence, { canEdit: true })
      return
    }
    isOpenedByKeyboard.value = e.detail === 0
    app.togglePopover(tool)
  }

  function run(tool: Tool, e: MouseEvent) {
    if (tool === 'link' || isPanel(tool)) insertion.remember()
    if (tool === 'link') links.open()
    else if (isPanel(tool)) openPanel(tool, e)
    else {
      app.popover = null
      formatting.format(tool as TextFormat)
    }
  }

  return { isOpenedByKeyboard, run }
}
