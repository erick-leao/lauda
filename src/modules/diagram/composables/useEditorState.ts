// O que está escolhido, debaixo do mouse, aberto ou sendo arrastado no editor.
import { computed, ref, shallowRef } from 'vue'
import type { Point } from '@/modules/mermaid'
import type { CellTarget } from '../services/placement'
import type { EditorMenu, EditorPanel, LinkOrigin, Selection } from '../types/diagram-editor.types'
import type { DiagramDrawing } from './useDiagramDrawing'

/** o que aparece no desenho enquanto algo é arrastado */
export type Ghost =
  /** uma ligação que está nascendo; pointer e target: onde a ponta está e o objeto que ela acha */
  | { type: 'link'; origin: LinkOrigin; pointer: Point; target: string | null }
  /** uma ligação que está mudando de ponta */
  | { type: 'edge-end'; index: number; end: 'from' | 'to'; pointer: Point; target: string | null }
  /** uma ideia indo para dentro de outra, ou uma parte da sequência mudando de ordem */
  | { type: 'move'; id: string; target: string | null }
  | { type: 'cell'; id: string; center: Point; target: CellTarget }

export interface Rect extends Point {
  width: number
  height: number
}

export type EditorState = ReturnType<typeof useEditorState>

export function useEditorState(drawing: DiagramDrawing, isCodeOpenAtStart: boolean) {
  const selection = shallowRef<Selection | null>(null)
  const selectedIds = computed(() => {
    if (selection.value?.type === 'many') return selection.value.ids
    return selection.value?.type === 'node' ? [selection.value.id] : []
  })

  const hovered = ref<string | null>(null)
  const hoveredEdge = ref<number | null>(null)
  /** sequência: a altura do mouse na linha da vida, onde a mensagem vai nascer */
  const lifelineY = ref<number | null>(null)

  const panel = shallowRef<EditorPanel | null>(null)
  const menu = ref<EditorMenu | null>(null)
  const isCodeOpen = ref(isCodeOpenAtStart)

  const dragging = ref<'canvas' | 'node' | null>(null)
  const ghost = shallowRef<Ghost | null>(null)
  /** as linhas que mostram com que objetos o que está sendo levado se alinhou */
  const guides = shallowRef<{ x?: number; y?: number } | null>(null)
  /** o grupo em que o objeto vai entrar */
  const enteringGroup = ref<string | null>(null)
  /** a área que escolhe vários objetos */
  const area = shallowRef<Rect | null>(null)
  /** o objeto novo que vem da lista */
  const dropped = shallowRef<(Point & { shape: string }) | null>(null)

  /** o que foi escolhido ainda está no desenho? */
  function exists(target: Selection) {
    const { boxes } = drawing
    if (target.type === 'edge') return !!drawing.edges.value[target.index]
    return target.type === 'node' ? !!boxes.value[target.id] : target.ids.every((id) => boxes.value[id])
  }

  function clearHover() {
    hovered.value = null
    hoveredEdge.value = null
  }

  function clearDragging() {
    dragging.value = null
    guides.value = null
    dropped.value = null
    enteringGroup.value = null
    area.value = null
  }

  /** depois de um desenho novo, esquece o que já não existe */
  function forgetMissing() {
    if (selection.value && !exists(selection.value)) {
      selection.value = null
      panel.value = null
    }
    if (hovered.value && !drawing.boxes.value[hovered.value]) hovered.value = null
  }

  function selectAll(ids: string[]) {
    if (ids.length > 1) selection.value = { type: 'many', ids }
    else selection.value = ids.length ? { type: 'node', id: ids[0] } : null
  }

  /** Shift e clique: põe na escolha ou tira dela. Um grupo e algo de dentro dele não ficam escolhidos juntos */
  function toggle(id: string) {
    const isRelated = (other: string) => drawing.isInGroup(id, other) || drawing.isInGroup(other, id)
    const ids = selectedIds.value.includes(id)
      ? selectedIds.value.filter((other) => other !== id)
      : [...selectedIds.value.filter((other) => !isRelated(other)), id]
    selectAll(ids)
    hovered.value = null
    panel.value = null
  }

  return {
    selection,
    selectedIds,
    hovered,
    hoveredEdge,
    lifelineY,
    panel,
    menu,
    isCodeOpen,
    dragging,
    ghost,
    guides,
    enteringGroup,
    area,
    dropped,
    clearHover,
    clearDragging,
    forgetMissing,
    selectAll,
    toggle,
  }
}
