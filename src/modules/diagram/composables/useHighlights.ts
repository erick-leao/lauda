// Os contornos em volta dos objetos: o que está escolhido, debaixo do mouse ou prestes a receber algo.
import { computed } from 'vue'
import { useDiagramParts } from './useDiagramEditor'

interface Highlight {
  id: string
  thickness: number
  /** quanto da cor do app cobre o objeto */
  tint?: number
}

export function useHighlights() {
  const { drawing, viewport, state, editing } = useDiagramParts()
  const { selection, selectedIds, hovered, ghost, enteringGroup, panel, dragging } = state

  /** o objeto que a ligação ou a ideia vai encontrar */
  const target = computed(() => {
    const current = ghost.value
    if (!current) return null
    if (current.type === 'cell') return current.target.occupant ?? null
    if (current.type === 'move') return current.target === current.id ? null : current.target
    return current.type === 'link' && current.target === current.origin.from ? null : current.target
  })

  const highlights = computed(() => {
    const found: Highlight[] = []
    if (target.value) found.push({ id: target.value, thickness: 2.5, tint: 10 })
    if (enteringGroup.value && enteringGroup.value !== target.value)
      found.push({ id: enteringGroup.value, thickness: 2.5, tint: 8 })
    if (selection.value?.type === 'many') found.push(...selection.value.ids.map((id) => ({ id, thickness: 2 })))
    if (hovered.value && !panel.value && !dragging.value && !selectedIds.value.includes(hovered.value))
      found.push({ id: hovered.value, thickness: 1.5 })
    if (selection.value?.type === 'node' && !editing.target.value && !ghost.value)
      found.push({ id: selection.value.id, thickness: 2 })
    return found
  })

  const styles = computed(() => {
    const { scale } = viewport.view.value
    return highlights.value.flatMap(({ id, thickness, tint }) => {
      const box = drawing.boxes.value[id]
      if (!box) return []
      const { x, y } = viewport.toScreen({ x: box.x - box.width / 2, y: box.y - box.height / 2 })
      const isOpenGroup = box.isGroup && !drawing.isFolded(id)
      return {
        left: `${x - 5}px`,
        top: `${y - 5}px`,
        width: `${box.width * scale + 10}px`,
        height: `${box.height * scale + 10}px`,
        borderRadius: `${isOpenGroup ? Math.max(8, 16 * scale + 5) : 14}px`,
        boxShadow: `0 0 0 ${thickness}px var(--act)`,
        background: tint ? `color-mix(in srgb, var(--ac) ${tint}%, transparent)` : undefined,
      }
    })
  })

  return { target, styles }
}
