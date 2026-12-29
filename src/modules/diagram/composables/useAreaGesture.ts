// Shift e arrastar: escolhe os objetos que ficam dentro da área.
import type { CanvasPoint, Gesture } from '../types/diagram-editor.types'
import type { DiagramDrawing } from './useDiagramDrawing'
import type { EditorState, Rect } from './useEditorState'
import type { ViewportControls } from './useViewport'

const TOLERANCE = 6

export function useAreaGesture(drawing: DiagramDrawing, viewport: ViewportControls, state: EditorState) {
  function idsIn(area: Rect) {
    const { scale } = viewport.view.value
    const inside = Object.entries(drawing.boxes.value)
      .filter(([, box]) => {
        const { x, y } = viewport.toScreen(box)
        const halfWidth = (box.width * scale) / 2
        const halfHeight = (box.height * scale) / 2
        return (
          x - halfWidth >= area.x - TOLERANCE &&
          x + halfWidth <= area.x + area.width + TOLERANCE &&
          y - halfHeight >= area.y - TOLERANCE &&
          y + halfHeight <= area.y + area.height + TOLERANCE
        )
      })
      .map(([id]) => id)
    // o grupo inteiro na área vale por tudo o que há nele
    return inside.filter((id) => !inside.some((other) => other !== id && drawing.isInGroup(id, other)))
  }

  function select(start: CanvasPoint, onClick: () => void): Gesture {
    const areaTo = (point: CanvasPoint): Rect => ({
      x: Math.min(point.x, start.x),
      y: Math.min(point.y, start.y),
      width: Math.abs(point.x - start.x),
      height: Math.abs(point.y - start.y),
    })
    return {
      move(point) {
        state.area.value = areaTo(point)
        state.clearHover()
      },
      drop: (point) => state.selectAll(idsIn(areaTo(point))),
      click: onClick,
    }
  }

  return { select }
}
