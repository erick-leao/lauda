// O objeto que está debaixo do ponteiro.
import type { Point } from '@/modules/mermaid'
import { area, contains } from '../services/placement'
import type { DiagramDrawing } from './useDiagramDrawing'
import type { DiagramHistory } from './useDiagramHistory'
import type { ViewportControls } from './useViewport'

/** até onde as setas em volta de um objeto continuam à vista */
const REACH = 34

export type HitTest = ReturnType<typeof useHitTest>

export function useHitTest(history: DiagramHistory, drawing: DiagramDrawing, viewport: ViewportControls) {
  const isSequence = () => history.kind.value.id === 'seq'

  /** isDropping: ao soltar algo, a mira é mais larga. from: quem está ligando, que não se liga ao próprio grupo */
  function nodeAt(point: Point, { isDropping = false, from }: { isDropping?: boolean; from?: string } = {}) {
    const boxes = drawing.boxes.value
    let found: string | null = null
    for (const [id, box] of Object.entries(boxes)) {
      if (from && (drawing.isInGroup(from, id) || drawing.isInGroup(id, from))) continue
      let isHit = contains(box, point, 0)
      if (isSequence()) {
        // a linha da vida, embaixo de cada parte, também vale
        const isBelow = point.y > box.y + box.height / 2
        const reach = isBelow && !isDropping ? 12 : box.width / 2 + (isDropping ? 8 : 0)
        isHit = point.y >= box.y - box.height / 2 && Math.abs(point.x - box.x) <= reach
      } else if (isDropping && !box.isGroup) {
        isHit = Math.abs(point.x - box.x) <= box.width / 2 + 8 && Math.abs(point.y - box.y) <= box.height / 2
      }
      if (isHit && (!found || area(box) < area(boxes[found]))) found = id
    }
    return found
  }

  /** perto o bastante para alcançar as setas em volta do objeto */
  function isNear(id: string, point: Point) {
    const box = drawing.boxes.value[id]
    if (!box) return false
    const reach = REACH / viewport.view.value.scale
    if (isSequence() && point.y > box.y) {
      const isAtBox = point.y < box.y + box.height / 2 + reach
      return Math.abs(point.x - box.x) < 16 + (isAtBox ? box.width / 2 : 0)
    }
    return Math.abs(point.x - box.x) < box.width / 2 + reach && Math.abs(point.y - box.y) < box.height / 2 + reach
  }

  /** na linha da vida de uma parte, e não na caixa dela */
  const isOnLifeline = (id: string, point: Point) => {
    const box = drawing.boxes.value[id]
    return isSequence() && point.y > box.y + box.height / 2 + 6
  }

  return { nodeAt, isNear, isOnLifeline }
}
