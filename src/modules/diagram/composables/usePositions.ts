// Quem arruma os objetos: o Mermaid, a grade ou a mão.
import { computed, nextTick } from 'vue'
import { gridFromDrawing, isHorizontal, objectsPerRow, setObjectsPerRow, toggleDirection } from '@/modules/mermaid'
import { positionModeOf } from '../services/placement'
import type { PositionMode } from '../types/diagram-editor.types'
import type { DiagramChanges } from './useDiagramChanges'
import type { DiagramDrawing } from './useDiagramDrawing'
import type { EditorState } from './useEditorState'
import type { Notices } from './useNotices'
import type { ViewportControls } from './useViewport'

interface Parts {
  drawing: DiagramDrawing
  viewport: ViewportControls
  state: EditorState
  notices: Notices
  changes: DiagramChanges
}

export type Positions = ReturnType<typeof usePositions>

export function usePositions({ drawing, viewport, state, notices, changes }: Parts) {
  const mode = computed(() => positionModeOf(drawing.diagram.value))
  /** a grade e a direção do Mermaid só valem no fluxograma e nos tipos parecidos; o C4 é arrumado em linhas */
  const isInRows = computed(() => drawing.diagram.value?.kind === 'c4')
  const modes = computed((): PositionMode[] => (isInRows.value ? ['auto', 'free'] : ['auto', 'grid', 'free']))
  const perRow = computed(() => (isInRows.value ? objectsPerRow(drawing.diagram.value!) : 0))
  const isDrawnHorizontally = computed(() => !!drawing.diagram.value && isHorizontal(drawing.diagram.value))

  async function fitAfter(change: Promise<void>) {
    await change
    await nextTick()
    viewport.fit()
  }

  function setMode(chosen: PositionMode) {
    state.menu.value = null
    notices.hasMovedByHand.value = false
    if (chosen === mode.value) return
    const change = changes.change(
      (diagram) => {
        if (chosen === 'grid') gridFromDrawing(diagram, drawing.boxes.value)
        else if (chosen === 'free') changes.freeze(diagram)
        else diagram.positions = diagram.grid = null
      },
      { selection: null },
    )
    fitAfter(change)
  }

  const turn = () => fitAfter(changes.change(toggleDirection))

  const setPerRow = (count: number) => fitAfter(changes.change((diagram) => setObjectsPerRow(diagram, count)))

  return { mode, modes, isInRows, perRow, isDrawnHorizontally, setMode, setPerRow, turn }
}
