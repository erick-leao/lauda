// Trazer um objeto novo da lista para o desenho.
import { groupUnder } from '../services/placement'
import type { CanvasPoint, Gesture } from '../types/diagram-editor.types'
import type { Creation } from './useCreation'
import type { DiagramDrawing } from './useDiagramDrawing'
import type { EditorState } from './useEditorState'
import type { HitTest } from './useHitTest'
import type { ViewportControls } from './useViewport'

/** na lista, o grupo é mais um objeto */
export const GROUP_SHAPE = 'group'

interface Parts {
  drawing: DiagramDrawing
  viewport: ViewportControls
  state: EditorState
  hitTest: HitTest
  creation: Creation
}

export function usePaletteGesture({ drawing, viewport, state, hitTest, creation }: Parts) {
  function create(shape: string) {
    if (shape === GROUP_SHAPE) creation.createGroup()
    else creation.createFromList(shape)
  }

  /** soltar em cima da lista é desistir */
  function isOverPalette({ clientX, clientY }: PointerEvent) {
    const palette = viewport.canvas.value!.querySelector('[data-paleta]')?.getBoundingClientRect()
    return !!palette && clientX < palette.right && clientY < palette.bottom
  }
  const isInCanvas = ({ x, y }: CanvasPoint) =>
    x >= 0 && y >= 0 && x <= viewport.size.width && y <= viewport.size.height

  function bring(shape: string): Gesture {
    return {
      move(point) {
        state.dropped.value = { x: point.x, y: point.y, shape }
        state.enteringGroup.value = groupUnder(point.inDrawing, drawing.diagram.value!, drawing.boxes.value)
        state.menu.value = null
      },
      drop(point, e) {
        if (!isInCanvas(point) || isOverPalette(e)) return
        const at = point.inDrawing
        if (shape === GROUP_SHAPE) {
          creation.createGroup(at)
          return
        }
        // solto em cima de um objeto, já nasce ligado a ele
        const target = hitTest.nodeAt(at, { isDropping: true })
        if (target && !drawing.isGroup(target)) creation.create({ shape, origin: { from: target } })
        else creation.create({ shape, at })
      },
      click: () => create(shape),
    }
  }

  return { bring, create }
}
