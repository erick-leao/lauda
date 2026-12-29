// As setas em volta do objeto debaixo do mouse e as pontas da ligação escolhida.
import { computed } from 'vue'
import { t } from '@/config/i18n'
import { END_ID, type Point } from '@/modules/mermaid'
import type { LinkOrigin, Side } from '../types/diagram-editor.types'
import { useDiagramParts } from './useDiagramEditor'

/** a distância entre o objeto e a seta */
const DISTANCE = 17
const ROTATION: Record<Side, number> = { top: -90, right: 0, bottom: 90, left: 180 }

interface Handle extends Point {
  origin: LinkOrigin
  rotation: number
}

export function useHandles() {
  const { drawing, viewport, state, editing, history, creation } = useDiagramParts()
  const { kind } = creation

  const isBusy = computed(
    () => !drawing.bounds.value || !history.isVisual.value || !!editing.target.value || !!state.ghost.value,
  )

  const nodeHandles = computed((): Handle[] => {
    const id = state.hovered.value
    const box = id && drawing.boxes.value[id]
    if (!box || id === END_ID || isBusy.value || state.panel.value || state.dragging.value) return []
    const { x, y } = viewport.toScreen(box)
    const { scale } = viewport.view.value
    const width = (box.width * scale) / 2 + DISTANCE
    const height = (box.height * scale) / 2 + DISTANCE
    if (kind.value === 'seq') {
      const lifelineY = state.lifelineY.value
      const origin = { from: id, y: lifelineY }
      return lifelineY === null
        ? [{ origin, x, y: y + height, rotation: 90 }]
        : [{ origin, x, y: viewport.toScreen({ x: 0, y: lifelineY }).y, rotation: 0 }]
    }
    const places: Record<Side, Point> = {
      top: { x, y: y - height },
      right: { x: x + width, y },
      bottom: { x, y: y + height },
      left: { x: x - width, y },
    }
    let sides: Side[] = ['top', 'right', 'bottom', 'left']
    // os ramos do mapa mental crescem para fora
    if (kind.value === 'mind')
      sides = drawing.diagram.value!.nodes.get(id)?.level ? [drawing.sideOf(id)] : ['left', 'right']
    return sides.map((side) => ({ origin: { from: id, side }, ...places[side], rotation: ROTATION[side] }))
  })
  const nodeHandleLabel = computed(() =>
    kind.value === 'mind' ? t('Clique para criar um ramo ou arraste') : t('Arraste para ligar ou clique para criar'),
  )

  const edgeHandles = computed(() => {
    const { selection } = state
    if (selection.value?.type !== 'edge' || isBusy.value || kind.value === 'mind') return []
    const { index } = selection.value
    const edge = drawing.edges.value[index]
    if (!edge) return []
    return [
      { index, end: 'from' as const, ...viewport.toScreen(edge.start) },
      { index, end: 'to' as const, ...viewport.toScreen(edge.end) },
    ]
  })

  return { nodeHandles, nodeHandleLabel, edgeHandles }
}
