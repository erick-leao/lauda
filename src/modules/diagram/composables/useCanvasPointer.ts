// O mouse, a caneta e os dedos na área do desenho: descobre qual gesto começou e o acompanha até o fim.
import { linkAt, type Point } from '@/modules/mermaid'
import { edgeIndexAt } from '../services/edges'
import { hasGroups } from '../services/node-options'
import type { CanvasPoint, Gesture, LinkOrigin } from '../types/diagram-editor.types'
import { useAreaGesture } from './useAreaGesture'
import type { Creation } from './useCreation'
import type { DiagramChanges } from './useDiagramChanges'
import type { DiagramDrawing } from './useDiagramDrawing'
import type { DiagramHistory } from './useDiagramHistory'
import type { EditorState } from './useEditorState'
import { useHitTest } from './useHitTest'
import { useLinkGesture } from './useLinkGesture'
import { useNodeGesture } from './useNodeGesture'
import type { Notices } from './useNotices'
import { usePaletteGesture } from './usePaletteGesture'
import type { Positions } from './usePositions'
import type { SelectionActions } from './useSelectionActions'
import type { TextEditing } from './useTextEditing'
import type { ViewportControls } from './useViewport'

interface Parts {
  history: DiagramHistory
  drawing: DiagramDrawing
  viewport: ViewportControls
  state: EditorState
  notices: Notices
  editing: TextEditing
  changes: DiagramChanges
  creation: Creation
  positions: Positions
  actions: SelectionActions
  focusEditor: () => void
  /** abre o link de um objeto */
  onFollow: (url: string) => void
}

/** um tremor do mouse ainda é um clique */
const CLICK_DISTANCE = 4
const MIDDLE_BUTTON = 1
/** o alto de um grupo aberto, em que o clique duplo muda o nome */
const GROUP_TITLE_HEIGHT = 34

const FLOATING = '[data-floating]'
const HANDLE = '.kn'

export type CanvasPointer = ReturnType<typeof useCanvasPointer>

export function useCanvasPointer(parts: Parts) {
  const { history, drawing, viewport, state, notices, editing, changes, creation, actions, focusEditor, onFollow } =
    parts
  const hitTest = useHitTest(history, drawing, viewport)
  const links = useLinkGesture({ drawing, state, notices, hitTest, changes, creation })
  const nodes = useNodeGesture({ ...parts, hitTest })
  const areas = useAreaGesture(drawing, viewport, state)
  const palette = usePaletteGesture({ drawing, viewport, state, hitTest, creation })

  let current: { gesture: Gesture; start: CanvasPoint; hasMoved: boolean } | null = null

  function begin(e: PointerEvent, gesture: Gesture) {
    current = { gesture, start: viewport.pointOf(e), hasMoved: false }
    try {
      viewport.canvas.value!.setPointerCapture(e.pointerId)
    } catch {
      // o ponteiro já se foi
    }
  }

  // ---- dois dedos

  const fingers = new Map<number, Point>()
  let pinch: (Point & { distance: number }) | null = null
  let isPinching = false

  function followPinch() {
    const [first, second] = [...fingers.values()]
    if (!second) return
    const middle = viewport.pointOf({ clientX: (first.x + second.x) / 2, clientY: (first.y + second.y) / 2 })
    const distance = Math.hypot(first.x - second.x, first.y - second.y)
    if (pinch) {
      viewport.zoomBy(distance / pinch.distance, middle)
      viewport.moveBy(middle.x - pinch.x, middle.y - pinch.y)
    }
    pinch = { x: middle.x, y: middle.y, distance }
  }

  // ---- os gestos do desenho

  function moveCanvas(start: CanvasPoint, onClick: () => void): Gesture {
    const { x, y, scale } = viewport.view.value
    return {
      move(point) {
        viewport.view.value = { scale, x: x + point.x - start.x, y: y + point.y - start.y }
        state.dragging.value = 'canvas'
        state.clearHover()
        notices.showsTip.value = false
      },
      drop: () => undefined,
      click: onClick,
    }
  }

  function clickOnNode(id: string, isAdding: boolean) {
    if (isAdding) {
      state.toggle(id)
      return
    }
    state.selection.value = { type: 'node', id }
    state.hovered.value = id
  }

  function gestureAt(e: PointerEvent): Gesture {
    const point = viewport.pointOf(e)
    if (!history.canEdit.value) {
      const url = linkAt(e.target as Element)
      return moveCanvas(point, () => {
        if (url && e.button !== MIDDLE_BUTTON) onFollow(url)
      })
    }
    const edge = edgeIndexAt(e.target as Element)
    let id = e.button === MIDDLE_BUTTON ? null : hitTest.nodeAt(point.inDrawing)
    // a ligação que passa por dentro de um grupo vem antes dele
    if (edge !== null && id && drawing.isGroup(id)) id = null

    const canChooseMany = hasGroups(creation.kind.value)
    if (e.shiftKey && canChooseMany && edge === null && (!id || drawing.isGroup(id)))
      return areas.select(point, () => id && state.toggle(id))
    if (id && history.isVisual.value) {
      const node = id
      return nodes.carry(node, point, () => clickOnNode(node, e.shiftKey && canChooseMany))
    }
    if (edge !== null)
      return moveCanvas(point, () => {
        state.selection.value = { type: 'edge', index: edge }
        state.clearHover()
      })
    return moveCanvas(point, () => {
      state.selection.value = null
      notices.showsTip.value = false
    })
  }

  function onDown(e: PointerEvent) {
    if ((e.target as Element).closest(`${FLOATING},${HANDLE}`) || e.button > MIDDLE_BUTTON) return
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (fingers.size === 2) {
      isPinching = true
      pinch = null
      current?.gesture.cancel?.()
      current = null
      return
    }
    const gesture = gestureAt(e)
    changes.finishEditing()
    e.preventDefault()
    focusEditor()
    begin(e, gesture)
    state.panel.value = null
    state.ghost.value = null
    if (state.menu.value === 'positions') state.menu.value = null
  }

  /** sem botão apertado: mostra o objeto ou a ligação debaixo do mouse */
  function hover(e: PointerEvent) {
    const target = e.target as Element
    if (editing.target.value || state.panel.value || target.closest(FLOATING) || !history.isVisual.value) return
    const point = viewport.pointOf(e).inDrawing
    const { hovered } = state
    const isOnHandle = !!target.closest(HANDLE)
    let id = isOnHandle ? hovered.value : hitTest.nodeAt(point)

    // as setas ficam em volta do objeto: ele continua em destaque até o mouse se afastar delas
    const isBackground = !id || (drawing.isGroup(id) && id !== hovered.value)
    if (!isOnHandle && isBackground && hovered.value && hitTest.isNear(hovered.value, point)) {
      const isInsideHoveredGroup = id && drawing.isGroup(hovered.value) && drawing.isInGroup(id, hovered.value)
      if (!isInsideHoveredGroup) id = hovered.value
    }
    const edge = !id || (drawing.isGroup(id) && !isOnHandle) ? edgeIndexAt(target) : null
    if (edge !== null) id = null

    if (!isOnHandle) state.lifelineY.value = id && hitTest.isOnLifeline(id, point) ? point.y : null
    hovered.value = id
    state.hoveredEdge.value = edge
  }

  function onMove(e: PointerEvent) {
    if (fingers.has(e.pointerId)) fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (isPinching) {
      followPinch()
      return
    }
    if (!current) {
      hover(e)
      return
    }
    const point = viewport.pointOf(e)
    const { start } = current
    if (!current.hasMoved && Math.hypot(point.x - start.x, point.y - start.y) < CLICK_DISTANCE) return
    current.hasMoved = true
    current.gesture.move(point)
  }

  function onUp(e: PointerEvent) {
    fingers.delete(e.pointerId)
    const wasPinching = isPinching
    isPinching = false
    const ended = current
    current = null
    if (!ended || wasPinching) return
    state.clearDragging()
    if (ended.hasMoved) ended.gesture.drop(viewport.pointOf(e), e)
    else ended.gesture.click?.()
  }

  function onCancel(e: PointerEvent) {
    fingers.delete(e.pointerId)
    isPinching = false
    current?.gesture.cancel?.()
    current = null
    state.ghost.value = null
    state.clearDragging()
    changes.redraw()
  }

  function onLeave() {
    if (!current && !state.panel.value) state.clearHover()
  }

  /** muda o texto do que está debaixo do mouse; no vazio, cria um objeto ali */
  function onDoubleClick(e: MouseEvent) {
    // o alvo do evento é a área inteira, que prendeu o ponteiro no primeiro clique
    const target = document.elementFromPoint(e.clientX, e.clientY)
    const isOnControl = [e.target as Element, target].some((element) => element?.closest(`${FLOATING},${HANDLE}`))
    if (isOnControl || !history.isVisual.value) return
    const point = viewport.pointOf(e)
    const at = point.inDrawing
    const edge = edgeIndexAt(target)
    let id = hitTest.nodeAt(at)
    if (id && drawing.isGroup(id) && !drawing.isFolded(id)) {
      const box = drawing.boxes.value[id]
      if (edge !== null || at.y > box.y - box.height / 2 + GROUP_TITLE_HEIGHT) id = null
    }
    if (id) {
      const box = drawing.boxes.value[id]
      if (creation.kind.value !== 'seq' || at.y < box.y + box.height / 2) actions.editText({ type: 'node', id })
    } else if (edge !== null) actions.editText({ type: 'edge', index: edge })
    else if (creation.canMove.value) {
      state.panel.value = { type: 'new', x: point.x, y: point.y, at }
      state.selection.value = null
      state.clearHover()
    }
  }

  // ---- os gestos que começam num botão

  function onWheel(e: WheelEvent) {
    if (viewport.onWheel(e)) notices.showsTip.value = false
  }

  function pullFromNode(e: PointerEvent, origin: LinkOrigin) {
    if (e.button === 0) begin(e, links.pull(origin, viewport.pointOf(e)))
  }
  const pullEdgeEnd = (e: PointerEvent, index: number, end: 'from' | 'to') => begin(e, links.moveEnd(index, end))
  function bringFromPalette(e: PointerEvent, shape: string) {
    if (e.button === 0) begin(e, palette.bring(shape))
  }

  return {
    onDown,
    onMove,
    onUp,
    onCancel,
    onLeave,
    onDoubleClick,
    onWheel,
    pullFromNode,
    pullEdgeEnd,
    bringFromPalette,
    createFromPalette: palette.create,
  }
}
