// Criar objetos e grupos, soltos ou já ligados a outro.
import { computed } from 'vue'
import { t } from '@/config/i18n'
import {
  addNode,
  boundaryFor,
  connect,
  createGroup as groupObjects,
  isEditable,
  moveToCell,
  shiftEdge,
  usualShape,
  type Diagram,
  type EditableKind,
  type Point,
} from '@/modules/mermaid'
import { hasGroups, hasStart, newNodeOptions, startsWithText } from '../services/node-options'
import { cellUnder, freeSpot, groupUnder, nextCell, spotBeside, spotInside } from '../services/placement'
import type { LinkOrigin } from '../types/diagram-editor.types'
import type { DiagramChanges } from './useDiagramChanges'
import type { DiagramDrawing } from './useDiagramDrawing'
import type { DiagramHistory } from './useDiagramHistory'
import type { EditorState } from './useEditorState'
import type { Positions } from './usePositions'
import type { ViewportControls } from './useViewport'

interface Parts {
  history: DiagramHistory
  drawing: DiagramDrawing
  viewport: ViewportControls
  state: EditorState
  changes: DiagramChanges
  positions: Positions
}

interface NewNode {
  shape: string
  /** o objeto de que ele sai, já ligado; no mapa mental, a ideia em que entra */
  origin?: LinkOrigin
  /** o ponto em que foi solto, nas medidas do desenho */
  at?: Point | null
}

export type Creation = ReturnType<typeof useCreation>

export function useCreation({ history, drawing, viewport, state, changes, positions }: Parts) {
  const { boxes, diagram } = drawing
  /** só é usado nos tipos que mudam pelo desenho */
  const kind = computed(() => history.kind.value.id as EditableKind)
  const canMove = computed(() => history.canEdit.value && !!history.kind.value.movable)

  const options = (from?: string) =>
    isEditable(history.kind.value.id) ? newNodeOptions(kind.value, diagram.value, from, hasStart(boxes.value)) : []

  /** na sequência a mensagem nova vai para a altura em que foi puxada, e não para o fim */
  function placeMessage(target: Diagram, index: number | undefined, y?: number | null) {
    if (kind.value !== 'seq' || y == null || index === undefined) return index
    const above = drawing.edges.value.filter((edge) => edge && edge.start.y < y).length
    while (index > above) index = shiftEdge(target, index, -1)
    return index
  }

  function create({ shape, origin, at }: NewNode) {
    const mode = positions.mode.value
    const { from, side = 'right', y } = origin ?? {}
    let group: string | null = null
    if (hasGroups(kind.value)) {
      if (at) group = groupUnder(at, diagram.value!, boxes.value)
      else if (from) group = diagram.value!.parents.get(from) ?? null
      if (!at && kind.value === 'c4') group = boundaryFor(diagram.value!, shape, group)
    }

    changes.change(
      (updated) => {
        let spot = at
        if (canMove.value && mode === 'free') {
          changes.freeze(updated)
          const start = from && boxes.value[from] ? spotBeside(boxes.value[from], side) : viewport.center()
          spot ??= freeSpot(start, boxes.value, side, !!group)
        }
        const cell =
          mode === 'grid' &&
          (at
            ? cellUnder(at, { diagram: diagram.value!, boxes: boxes.value, group }).cell
            : nextCell(updated, group, from, side))

        const id = addNode(updated, shape, undefined, { parent: from, group })
        if (group) updated.parents.set(id, group)
        if (from && kind.value !== 'mind') {
          // ao começo não chega nada: a ligação sai dele
          const [start, end] = shape === 'start' ? [id, from] : [from, id]
          placeMessage(updated, connect(updated, start, end), y)
        }
        if (mode === 'free' && canMove.value && spot) updated.positions![id] = { x: spot.x, y: spot.y }
        if (cell) moveToCell(updated, id, cell)
        return id
      },
      { anchor: from, editsText: startsWithText(shape) },
    )
    state.clearHover()
    state.menu.value = null
  }

  /** agrupa o que está escolhido; sem nada escolhido, ou solto num ponto, cria um grupo com um objeto */
  function createGroup(at?: Point) {
    const ids = at ? [] : state.selectedIds.value
    const mode = positions.mode.value
    changes.change(
      (updated) => {
        if (ids.length) return groupObjects(updated, ids)
        const above = at ? groupUnder(at, diagram.value!, boxes.value) : null
        if (mode === 'free') changes.freeze(updated)
        const id =
          kind.value === 'c4'
            ? addNode(updated, usualShape(updated), undefined, { group: above })
            : addNode(updated, 'rect', t('Etapa'), { group: above })
        if (above) updated.parents.set(id, above)
        if (mode === 'free') updated.positions![id] = at ? { x: at.x, y: at.y } : viewport.center()
        if (mode === 'grid')
          moveToCell(
            updated,
            id,
            at
              ? cellUnder(at, { diagram: diagram.value!, boxes: boxes.value, group: above }).cell
              : { row: 1 + Math.max(0, ...Object.values(updated.grid!).map(({ row }) => row)), column: 1 },
          )
        return groupObjects(updated, [id])
      },
      { editsText: true },
    )
    state.clearHover()
    state.menu.value = null
  }

  function createInside(group: string, shape: string) {
    create({ shape, at: spotInside(group, diagram.value!, boxes.value, positions.mode.value === 'free') })
  }

  /** da lista de objetos: vai para dentro do grupo ou da ideia escolhida */
  function createFromList(shape: string) {
    const { selection } = state
    const id = selection.value?.type === 'node' ? selection.value.id : undefined
    if (id && drawing.isGroup(id) && !drawing.isFolded(id)) createInside(id, shape)
    else create({ shape, origin: id && kind.value === 'mind' ? { from: id } : undefined })
  }

  /** liga ao que a pessoa escolher; se só houver uma opção, cria sem perguntar */
  function choose(origin: LinkOrigin, pointer: Point, at: Point | null) {
    const [first, ...others] = kind.value === 'mind' ? options().slice(0, 1) : options(origin.from)
    if (!others.length) {
      create({ shape: first.id, origin, at })
      return
    }
    state.panel.value = { type: 'new', x: pointer.x, y: pointer.y, origin, at }
    state.clearHover()
  }

  return { kind, canMove, options, create, createGroup, createInside, createFromList, choose, placeMessage }
}
