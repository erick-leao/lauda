// A visão geral: o desenho inteiro em miniatura, com a parte que está na tela.
import { computed } from 'vue'
import type { Point } from '@/modules/mermaid'
import { useDiagramParts } from './useDiagramEditor'

export const MINIMAP = { width: 176, height: 116, padding: 8 }
/** quanto do desenho pode ficar fora da tela sem que a miniatura precise aparecer */
const TOLERANCE = 8

export function useMinimap() {
  const { drawing, viewport } = useDiagramParts()
  const { view, size, isRoomy } = viewport

  /** a escala da miniatura e onde o desenho começa nela */
  const layout = computed(() => {
    const bounds = drawing.bounds.value
    if (!bounds) return null
    const width = MINIMAP.width - 2 * MINIMAP.padding
    const height = MINIMAP.height - 2 * MINIMAP.padding
    const scale = Math.min(width / bounds.width, height / bounds.height)
    return {
      bounds,
      scale,
      left: MINIMAP.padding + (width - bounds.width * scale) / 2,
      top: MINIMAP.padding + (height - bounds.height * scale) / 2,
    }
  })

  const isNeeded = computed(() => {
    if (!layout.value || !isRoomy.value) return false
    const { x, y, width, height } = layout.value.bounds
    const start = viewport.toScreen({ x, y })
    const end = viewport.toScreen({ x: x + width, y: y + height })
    return (
      start.x < -TOLERANCE || start.y < -TOLERANCE || end.x > size.width + TOLERANCE || end.y > size.height + TOLERANCE
    )
  })

  const visibleArea = computed(() => {
    if (!layout.value) return {}
    const { bounds, scale, left, top } = layout.value
    const { x, y, scale: zoom } = view.value
    return {
      left: `${left + (-x / zoom - bounds.x) * scale}px`,
      top: `${top + (-y / zoom - bounds.y) * scale}px`,
      width: `${(size.width / zoom) * scale}px`,
      height: `${(size.height / zoom) * scale}px`,
    }
  })

  /** leva a tela para um ponto da miniatura */
  function goTo(point: Point) {
    if (!layout.value) return
    const { bounds, scale, left, top } = layout.value
    viewport.centerOn({ x: bounds.x + (point.x - left) / scale, y: bounds.y + (point.y - top) / scale })
  }

  return { isNeeded, visibleArea, goTo }
}
