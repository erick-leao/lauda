// O campo que se abre em cima do objeto, do grupo ou da ligação para mudar o texto.
import { computed, ref, shallowRef } from 'vue'
import { edgesOf, type Box } from '@/modules/mermaid'
import { clamp } from '@/utils/text'
import { canEditText } from '../services/node-options'
import type { Selection } from '../types/diagram-editor.types'
import type { DiagramDrawing } from './useDiagramDrawing'
import type { ViewportControls } from './useViewport'

type Editable = Exclude<Selection, { type: 'many' }>

export const EDIT_LINE_HEIGHT = 21

export type TextEditing = ReturnType<typeof useTextEditing>

export function useTextEditing(drawing: DiagramDrawing, viewport: ViewportControls) {
  const target = shallowRef<Editable | null>(null)
  const text = ref('')
  let original = ''

  function textOf(selection: Editable) {
    const diagram = drawing.diagram.value!
    if (selection.type === 'edge') return edgesOf(diagram)[selection.index]?.label ?? ''
    return diagram.groups.get(selection.id)?.title ?? diagram.nodes.get(selection.id)?.text ?? ''
  }

  function open(selection: Editable) {
    text.value = original = textOf(selection)
    target.value = selection
  }

  const canEdit = (selection: Selection): selection is Editable =>
    selection.type === 'edge' || (selection.type === 'node' && canEditText(drawing.diagram.value!, selection.id))

  /** fecha o campo e devolve o que mudar no código, se algo mudou */
  function close({ isCancelled = false } = {}): { selection: Editable; text: string } | null {
    const selection = target.value
    if (!selection) return null
    target.value = null
    const typed = text.value.trim()
    if (isCancelled || typed === original) return null
    // um objeto não fica sem nome; uma ligação pode ficar sem texto
    return typed || selection.type === 'edge' ? { selection, text: typed } : null
  }

  const rows = computed(() => text.value.split('\n').length)

  /** onde o campo aparece: no lugar do texto que ele muda */
  const place = computed(() => {
    const selection = target.value
    if (!selection) return null
    let box: Box | undefined
    if (selection.type === 'edge') {
      const edge = drawing.edges.value[selection.index]
      if (edge) box = { ...edge.middle, width: 120, height: 30 }
    } else {
      box = drawing.boxes.value[selection.id]
      // o nome do grupo fica no alto dele
      if (box?.isGroup && !drawing.isFolded(selection.id))
        box = { x: box.x, y: box.y - box.height / 2 + 15, width: 140, height: 24 }
    }
    if (!box) return null
    const { x, y } = viewport.toScreen(box)
    const width = clamp(box.width * viewport.view.value.scale + 28, 170, 420)
    return { left: x - width / 2, top: y - (rows.value * EDIT_LINE_HEIGHT + 18) / 2, width }
  })

  return { target, text, rows, place, open, canEdit, close }
}
