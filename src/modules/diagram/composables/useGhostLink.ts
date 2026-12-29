// O traço da ligação que está sendo puxada, dos dois lados: de onde sai e onde o ponteiro está.
import { computed } from 'vue'
import type { Point } from '@/modules/mermaid'
import { borderPoint, dotPath, linkPath } from '../services/edges'
import { SIDES } from '../services/placement'
import { useDiagramParts } from './useDiagramEditor'

export function useGhostLink() {
  const { drawing, viewport, state, creation } = useDiagramParts()
  const { toScreen, view } = viewport

  function startOf(from: string, side: keyof typeof SIDES | undefined, y?: number | null): Point {
    const box = drawing.boxes.value[from]
    if (!side) return toScreen({ x: box.x, y: y ?? box.y + box.height / 2 })
    const direction = SIDES[side]
    return toScreen({ x: box.x + (direction.x * box.width) / 2, y: y ?? box.y + (direction.y * box.height) / 2 })
  }

  return computed(() => {
    const ghost = state.ghost.value
    if (ghost?.type !== 'link' && ghost?.type !== 'edge-end') return null
    let start: Point
    if (ghost.type === 'link') start = startOf(ghost.origin.from, ghost.origin.side, ghost.origin.y)
    else {
      const edge = drawing.edges.value[ghost.index]
      if (!edge) return null
      start = toScreen(ghost.end === 'from' ? edge.end : edge.start)
    }

    let end = toScreen(ghost.pointer)
    const target = ghost.target && drawing.boxes.value[ghost.target]
    if (target && creation.kind.value !== 'seq') {
      const { scale } = view.value
      const box = { ...toScreen(target), width: target.width * scale, height: target.height * scale }
      end = borderPoint(box, start)
    }
    const side = ghost.type === 'link' ? ghost.origin.side : undefined
    return { line: linkPath(start, end, side), tip: dotPath(end) }
  })
}
