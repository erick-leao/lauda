// Arrastar um objeto: para outro ponto, outra célula da grade, outro grupo, outra ideia ou outra ordem.
import { t } from '@/config/i18n'
import {
  moveIdea,
  moveToCell,
  moveToGroup,
  parseDiagram,
  reorderParticipants,
  writeDiagram,
  type Box,
  type Diagram,
  type Point,
} from '@/modules/mermaid'
import { cellUnder, freezePositions, groupUnder, type Boxes, type CellTarget } from '../services/placement'
import type { CanvasPoint, Gesture, PositionMode, Selection } from '../types/diagram-editor.types'
import type { Creation } from './useCreation'
import type { DiagramChanges } from './useDiagramChanges'
import type { DiagramDrawing } from './useDiagramDrawing'
import type { DiagramHistory } from './useDiagramHistory'
import type { EditorState } from './useEditorState'
import type { HitTest } from './useHitTest'
import type { Notices } from './useNotices'
import type { Positions } from './usePositions'
import type { ViewportControls } from './useViewport'

interface Parts {
  history: DiagramHistory
  drawing: DiagramDrawing
  viewport: ViewportControls
  state: EditorState
  notices: Notices
  hitTest: HitTest
  changes: DiagramChanges
  creation: Creation
  positions: Positions
}

/** o desenho como estava quando o objeto saiu do lugar */
interface Departure {
  source: string
  diagram: Diagram
  boxes: Boxes
  mode: PositionMode
  home: string | null
}

/** a que distância um objeto gruda no alinhamento de outro */
const SNAP = 7

export function useNodeGesture(parts: Parts) {
  const { history, drawing, viewport, state, notices, hitTest, changes, creation, positions } = parts
  let hasWarned = false

  function carry(id: string, start: CanvasPoint, onClick: () => void): Gesture {
    const { selectedIds } = state
    const ids = selectedIds.value.length > 1 && selectedIds.value.includes(id) ? [...selectedIds.value] : [id]
    if (!creation.canMove.value) return { ...reorder(id), click: onClick }
    // a grade ou a mão: só se sabe quando o objeto sai do lugar, porque um desenho pode estar a caminho
    let gesture: Gesture | null = null
    const begin = () => {
      const departure: Departure = {
        source: history.source.value,
        diagram: drawing.diagram.value!,
        boxes: { ...drawing.boxes.value },
        mode: positions.mode.value,
        home: drawing.diagram.value!.parents.get(id) ?? null,
      }
      const carried = { id, ids, start: start.inDrawing }
      return departure.mode === 'grid' ? moveInGrid(carried, departure) : moveFreely(carried, departure)
    }
    return {
      move: (point) => (gesture ??= begin()).move(point),
      drop: (point, e) => gesture?.drop(point, e),
      click: onClick,
      cancel: () => gesture?.cancel?.(),
    }
  }

  interface Carried {
    id: string
    ids: string[]
    start: Point
  }

  const selectionOf = ({ id, ids }: Carried): Selection =>
    ids.length > 1 ? { type: 'many', ids } : { type: 'node', id }

  const groupAt = (point: CanvasPoint, { ids }: Carried, { diagram, boxes }: Departure) =>
    diagram.groups.size ? groupUnder(point.inDrawing, diagram, boxes, ids) : null

  /** conta que o objeto entrou num grupo ou saiu dele */
  function announceMove({ id, ids }: Carried, group: string | null) {
    const isMany = ids.length > 1
    const what = isMany ? t('{0} objetos', ids.length) : drawing.nameOf(id)
    if (group) {
      const name = drawing.nameOf(group)
      notices.say(isMany ? t('{0} entraram em {1}.', what, name) : t('{0} entrou em {1}.', what, name))
    } else notices.say(isMany ? t('{0} saíram do grupo.', what) : t('{0} saiu do grupo.', what))
  }

  // ---- os tipos em que a posição é a ordem no código

  function reorder(id: string): Gesture {
    const isMindmap = creation.kind.value === 'mind'
    const targetAt = (point: CanvasPoint) => hitTest.nodeAt(point.inDrawing, { isDropping: true })
    return {
      move(point) {
        state.ghost.value = { type: 'move', id, target: isMindmap ? targetAt(point) : null }
        state.clearHover()
      },
      drop(point) {
        state.ghost.value = null
        if (isMindmap) {
          const target = targetAt(point)
          if (target && target !== id) changes.change((diagram) => moveIdea(diagram, id, target))
          return
        }
        const { boxes } = drawing
        changes.change((diagram) => {
          reorderParticipants(diagram, (participants) => {
            const others = participants.filter((other) => other !== id)
            const at = others.filter((other) => boxes.value[other].x < point.inDrawing.x).length
            return others.toSpliced(at, 0, id)
          })
          return id
        })
      },
    }
  }

  // ---- na grade

  function moveInGrid(carried: Carried, departure: Departure): Gesture {
    const { id, start } = carried
    const box = departure.boxes[id]
    let group: string | null = departure.home
    let target: CellTarget | null = null
    return {
      move(point) {
        const { x, y } = point.inDrawing
        group = groupAt(point, carried, departure)
        target = cellUnder(point.inDrawing, { diagram: drawing.diagram.value!, boxes: drawing.boxes.value, group, id })
        state.ghost.value = { type: 'cell', id, center: { x: box.x + x - start.x, y: box.y + y - start.y }, target }
        state.enteringGroup.value = group !== departure.home ? group : null
        state.clearHover()
        state.panel.value = null
        notices.showsTip.value = false
      },
      drop() {
        state.ghost.value = null
        if (!target) return
        const { cell } = target
        const hasMoved = group !== departure.home
        const diagram = parseDiagram(history.source.value)
        diagram.grid![id] ??= { row: 1, column: 1 }
        if (hasMoved) {
          delete diagram.grid![id]
          moveToGroup(diagram, id, group)
        }
        moveToCell(diagram, id, cell)
        changes.replace(writeDiagram(diagram), { selection: selectionOf(carried) })
        if (hasMoved) announceMove(carried, group)
      },
    }
  }

  // ---- à mão, com o desenho refeito a cada passo

  function moveFreely(carried: Carried, departure: Departure): Gesture {
    const { id, ids, start } = carried
    const { boxes, home } = departure
    /** um grupo aberto anda levando o que há dentro dele */
    const contentsOf = (moved: string) =>
      !drawing.isGroup(moved) || drawing.isFolded(moved)
        ? [moved]
        : Object.keys(boxes).filter(
            (other) => drawing.isInGroup(other, moved) && (!drawing.isGroup(other) || drawing.isFolded(other)),
          )
    const moving = [...new Set(ids.flatMap(contentsOf))]
    const isOpenGroup = (other: string) => !!boxes[other].isGroup && !drawing.isFolded(other)
    const others = Object.keys(boxes)
      .filter((other) => !moving.includes(other) && !ids.includes(other) && !isOpenGroup(other))
      .map((other) => boxes[other])

    const initial = freezePositions(parseDiagram(departure.source), boxes, drawing.isFolded)
    const spots: Record<string, Point> = { ...initial }
    let group = home
    let diagram: Diagram | null = null
    let frame = 0
    let isDone = false

    /** o diagrama com os objetos já no grupo em que estão entrando */
    function diagramIn(newGroup: string | null) {
      const updated = parseDiagram(departure.source)
      updated.grid = null
      updated.positions = spots
      if (newGroup !== home) for (const moved of ids) moveToGroup(updated, moved, newGroup)
      return updated
    }

    function snap(center: Point) {
      const reach = SNAP / viewport.view.value.scale
      const isAligned = (axis: 'x' | 'y') => (box: Box) => Math.abs(box[axis] - center[axis]) < reach
      return { x: others.find(isAligned('x'))?.x, y: others.find(isAligned('y'))?.y }
    }

    async function drawFrame(guides: { x?: number; y?: number }) {
      frame = 0
      const show = await drawing.prepare(writeDiagram(diagram!), { isLive: true })
      if (isDone) return
      show?.()
      state.dragging.value = 'node'
      state.guides.value = guides
      state.enteringGroup.value = group !== home ? group : null
      state.selection.value = selectionOf(carried)
      state.panel.value = null
      state.clearHover()
      notices.showsTip.value = false
    }

    function stop() {
      isDone = true
      cancelAnimationFrame(frame)
    }

    return {
      move(point) {
        const target = groupAt(point, carried, departure)
        if (!diagram || target !== group) {
          group = target
          diagram = diagramIn(target)
        }
        const from = boxes[id]
        const center = {
          x: from.x + point.inDrawing.x - start.x,
          y: from.y + point.inDrawing.y - start.y,
        }
        const guides = snap(center)
        const x = (guides.x ?? center.x) - from.x
        const y = (guides.y ?? center.y) - from.y
        for (const moved of moving) spots[moved] = { x: initial[moved].x + x, y: initial[moved].y + y }
        // um desenho por quadro, com a posição mais nova
        cancelAnimationFrame(frame)
        frame = requestAnimationFrame(() => drawFrame(guides))
      },
      cancel: stop,
      drop() {
        stop()
        if (!diagram) return
        const hasMoved = group !== home
        const selection = selectionOf(carried)
        if (hasMoved && departure.mode === 'auto') {
          // o Mermaid arruma o grupo novo sozinho: ninguém pediu posições livres
          const updated = parseDiagram(departure.source)
          for (const moved of ids) moveToGroup(updated, moved, group)
          changes.replace(writeDiagram(updated), { selection })
          announceMove(carried, group)
          return
        }
        changes.replace(writeDiagram(diagram), { selection })
        state.hovered.value = id
        if (hasMoved) announceMove(carried, group)
        else if (departure.mode === 'auto' && !hasWarned) {
          hasWarned = true
          notices.hasMovedByHand.value = true
          notices.message.value = null
        }
      },
    }
  }

  return { carry }
}
