// A folha do desenho: arrastar, aproximar e enquadrar.
import { computed, onMounted, onScopeDispose, reactive, shallowRef } from 'vue'
import type { Point } from '@/modules/mermaid'
import { useAppStore } from '@/stores/app.store'
import { clamp } from '@/utils/text'
import type { CanvasPoint, Viewport } from '../types/diagram-editor.types'
import type { DiagramDrawing } from './useDiagramDrawing'
import type { DiagramHistory } from './useDiagramHistory'

/** daqui para cima a lista de objetos mostra os nomes */
const ROOMY_FROM = 900
const MIN_SCALE = 0.12
const MAX_SCALE = 6
/** ao enquadrar, um desenho pequeno não cresce mais que isto */
const MAX_FIT_SCALE = 1.5
const MIN_FIT_SCALE = 0.15
const TOP = 64
/** a menor volta da roda de um mouse; o trackpad manda passos bem menores */
const MOUSE_STEP = 80

/** o evento de pinça do Safari, que a biblioteca de tipos não conhece */
type GestureEvent = UIEvent & { scale: number; clientX: number; clientY: number }

export type ViewportControls = ReturnType<typeof useViewport>

export function useViewport(drawing: DiagramDrawing, history: DiagramHistory) {
  const app = useAppStore()
  const canvas = shallowRef<HTMLElement | null>(null)
  const size = reactive({ width: 0, height: 0 })
  const view = shallowRef<Viewport>({ x: 0, y: 0, scale: 1 })
  const isRoomy = computed(() => app.windowWidth >= ROOMY_FROM)

  let observer: ResizeObserver | undefined
  onMounted(() => {
    observer = new ResizeObserver(measure)
    observer.observe(canvas.value!)
    measure()
  })
  onScopeDispose(() => observer?.disconnect())

  function measure() {
    size.width = canvas.value!.clientWidth
    size.height = canvas.value!.clientHeight
  }

  /** a parte da área que a lista de objetos e os botões não cobrem */
  function freeArea() {
    measure()
    let left = 0
    if (history.isVisual.value) left = isRoomy.value ? 204 : 64
    return { left, width: size.width - left, height: size.height - 2 * TOP }
  }

  const toScreen = ({ x, y }: Point): Point => ({
    x: x * view.value.scale + view.value.x,
    y: y * view.value.scale + view.value.y,
  })
  const toDrawing = ({ x, y }: Point): Point => ({
    x: (x - view.value.x) / view.value.scale,
    y: (y - view.value.y) / view.value.scale,
  })

  /** onde o ponteiro está na área do editor */
  function pointOf({ clientX, clientY }: { clientX: number; clientY: number }): CanvasPoint {
    const rect = canvas.value!.getBoundingClientRect()
    const point = { x: clientX - rect.left, y: clientY - rect.top }
    return { ...point, inDrawing: toDrawing(point) }
  }

  function moveBy(x: number, y: number) {
    view.value = { ...view.value, x: view.value.x + x, y: view.value.y + y }
  }

  /** aproxima ou afasta sem tirar do lugar o ponto dado; sem ele, vale o meio da área */
  function zoomBy(factor: number, at: Point = { x: size.width / 2, y: size.height / 2 }) {
    const { x, y, scale } = view.value
    const updated = clamp(scale * factor, MIN_SCALE, MAX_SCALE)
    const ratio = updated / scale
    view.value = { scale: updated, x: at.x - (at.x - x) * ratio, y: at.y - (at.y - y) * ratio }
  }

  function showsAll() {
    const { bounds } = drawing
    if (!bounds.value || !canvas.value) return false
    const { left } = freeArea()
    const { scale } = view.value
    const { x, y } = toScreen(bounds.value)
    return (
      x > left - 24 &&
      y > 0 &&
      x + bounds.value.width * scale < size.width + 24 &&
      y + bounds.value.height * scale < size.height - 30
    )
  }

  function fit() {
    const bounds = drawing.bounds.value
    if (!bounds || !canvas.value) return
    const free = freeArea()
    const scale = clamp(
      Math.min((free.width - 56) / bounds.width, free.height / bounds.height),
      MIN_FIT_SCALE,
      MAX_FIT_SCALE,
    )
    view.value = {
      scale,
      x: free.left + free.width / 2 - (bounds.x + bounds.width / 2) * scale,
      y: TOP + free.height / 2 - (bounds.y + bounds.height / 2) * scale,
    }
  }

  /** põe no meio da área livre um ponto do desenho */
  function centerOn({ x, y }: Point) {
    const { left, width } = freeArea()
    const { scale } = view.value
    view.value = { scale, x: left + width / 2 - x * scale, y: size.height / 2 - y * scale }
  }

  /** o ponto do desenho que está no meio da área livre */
  function center(): Point {
    const { left, width } = freeArea()
    return toDrawing({ x: left + width / 2, y: size.height / 2 })
  }

  /** traz para a parte visível um objeto que ficou fora dela */
  function reveal(id: string) {
    const box = drawing.boxes.value[id]
    if (!box || !canvas.value) return
    const { left } = freeArea()
    const { x, y } = toScreen(box)
    const halfWidth = (box.width * view.value.scale) / 2 + 24
    const halfHeight = (box.height * view.value.scale) / 2 + 24
    let right = 0
    let down = 0
    if (x - halfWidth < left) right = left - x + halfWidth
    else if (x + halfWidth > size.width) right = size.width - x - halfWidth
    if (y - halfHeight < TOP) down = TOP - y + halfHeight
    else if (y + halfHeight > size.height - 70) down = size.height - 70 - y - halfHeight
    if (right || down) moveBy(right, down)
  }

  /** a roda do mouse aproxima; dois dedos no trackpad andam, e com Ctrl ou ⌘ aproximam. Diz se o desenho andou */
  function onWheel(e: WheelEvent) {
    if ((e.target as Element).closest('textarea,[data-floating]')) return false
    e.preventDefault()
    const isInLines = e.deltaMode === WheelEvent.DOM_DELTA_LINE
    const isMouse = isInLines || (!e.deltaX && Math.abs(e.deltaY) >= MOUSE_STEP)
    if (!e.ctrlKey && !e.metaKey && !isMouse) {
      moveBy(-e.deltaX, -e.deltaY)
      return true
    }
    const amount = clamp(isInLines ? e.deltaY * 33 : e.deltaY, -160, 160)
    zoomBy(Math.exp(-amount * (e.ctrlKey && !isMouse ? 0.01 : 0.0016)), pointOf(e))
    return false
  }

  /** dois dedos no trackpad do Mac */
  let pinchScale = 1
  function onGesture(event: Event) {
    const e = event as GestureEvent
    e.preventDefault()
    const isChanging = e.type === 'gesturechange'
    if (isChanging) zoomBy(e.scale / pinchScale, pointOf(e))
    pinchScale = isChanging ? e.scale : 1
  }

  return {
    canvas,
    size,
    view,
    isRoomy,
    toScreen,
    pointOf,
    moveBy,
    zoomBy,
    showsAll,
    fit,
    center,
    centerOn,
    reveal,
    onWheel,
    onGesture,
  }
}
