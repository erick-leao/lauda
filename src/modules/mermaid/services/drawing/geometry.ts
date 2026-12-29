import type { Box } from '../../domain/operations'
import type { DrawingMap } from './drawing-map'

export const SVG = 'http://www.w3.org/2000/svg'

export function svgElement<K extends keyof SVGElementTagNameMap>(name: K, attributes: Record<string, string> = {}) {
  const element = document.createElementNS(SVG, name)
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value)
  return element
}

export const translate = (x: number, y: number) => `translate(${x},${y})`

/** move um elemento sem perder a transformação que ele já tem */
export function moveBy(element: Element, x: number, y: number) {
  element.setAttribute('transform', `${translate(x, y)} ${element.getAttribute('transform') || ''}`)
}

// No WebKit, o motor do Linux e do Mac, getScreenCTM() esquece a escala que o CSS dá ao que está em volta do desenho.
// Ele só serve para comparar dois elementos do mesmo desenho; da tela para o desenho, vale o tamanho que o desenho tem.

const screenMatrix = (element: SVGGraphicsElement) => DOMMatrix.fromMatrix(element.getScreenCTM()!)

/** das medidas de um elemento para as de outro do mesmo desenho */
export const matrixBetween = (from: SVGGraphicsElement, to: SVGGraphicsElement) =>
  screenMatrix(to).inverse().multiply(screenMatrix(from))

/** das medidas da tela para as do desenho */
function screenToDrawing(svg: SVGSVGElement) {
  const { left, top, width, height } = svg.getBoundingClientRect()
  const box = svg.viewBox.baseVal
  const scale = Math.min(width / box.width, height / box.height)
  // o desenho fica no meio do espaço que sobra
  const x = left + (width - box.width * scale) / 2
  const y = top + (height - box.height * scale) / 2
  return new DOMMatrix([1 / scale, 0, 0, 1 / scale, box.x - x / scale, box.y - y / scale])
}

/** das medidas da tela para as de um elemento do desenho, ou do desenho inteiro */
export function screenToLocal(element: SVGGraphicsElement) {
  const svg = element.ownerSVGElement ?? (element as SVGSVGElement)
  return matrixBetween(svg, element).multiply(screenToDrawing(svg))
}

export const isGroupBox = (element: Element) => element.classList.contains('cluster')
export const isClosedGroup = (element: Element) => element.classList.contains('node')

/** o contorno do objeto, sem o texto */
export const outlineOf = (node: Element) =>
  node.querySelector<SVGGraphicsElement>(
    ':scope>.label-container,:scope>.outer-path,:scope>rect,:scope>circle,:scope>polygon,:scope>path',
  ) || node

/** um retângulo de cantos arredondados; em tabelas, só os de baixo ou nenhum */
export function roundedRect(
  { x, y, width: w, height: h }: { x: number; y: number; width: number; height: number },
  radius: number,
  corners: 'all' | 'bottom' | 'none' = 'all',
) {
  const r = Math.min(radius, h / 2, w / 2)
  if (corners === 'none') return `M${x} ${y}h${w}v${h}h${-w}z`
  const bottom = `a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}`
  if (corners === 'bottom') return `M${x} ${y}h${w}v${h - r}${bottom}z`
  return (
    `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}${bottom}` +
    `v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}z`
  )
}

/** o centro e o tamanho de cada objeto e grupo, nas medidas do desenho */
export function boxesOf(svg: SVGSVGElement, map: DrawingMap): Record<string, Box> {
  const inverse = screenToLocal(svg)
  const boxes: Record<string, Box> = {}
  const add = (id: string, outline: Element, isGroup: boolean) => {
    const rect = outline.getBoundingClientRect()
    const center = new DOMPoint(rect.left + rect.width / 2, rect.top + rect.height / 2).matrixTransform(inverse)
    boxes[id] = { x: center.x, y: center.y, width: rect.width * inverse.a, height: rect.height * inverse.a }
    if (isGroup) boxes[id].isGroup = true
  }
  map.nodes.forEach((element, id) => add(id, outlineOf(element), false))
  map.groups.forEach((element, id) =>
    add(id, isClosedGroup(element) ? outlineOf(element) : element.querySelector('rect,path')!, true),
  )
  return boxes
}

/** põe o texto no meio do contorno */
export function centerText(svg: SVGSVGElement, node: Element) {
  const text = node.querySelector('text')
  const label = text?.closest('.label')
  if (!text || !label) return
  const { a: scale } = screenToLocal(svg)
  const from = text.getBoundingClientRect()
  const to = outlineOf(node).getBoundingClientRect()
  moveBy(
    label,
    (to.left + to.width / 2 - from.left - from.width / 2) * scale,
    (to.top + to.height / 2 - from.top - from.height / 2) * scale,
  )
}

const MARGIN = 16

/** ajusta o quadro ao que está desenhado */
export function fitViewBox(svg: SVGSVGElement) {
  const inverse = screenToLocal(svg)
  let left = 1e9
  let top = 1e9
  let right = -1e9
  let bottom = -1e9
  for (const element of svg.querySelectorAll('g.node,path[data-edge],.edgeLabel,g.cluster')) {
    const rect = element.getBoundingClientRect()
    if (!rect.width && !rect.height) continue
    const start = new DOMPoint(rect.left, rect.top).matrixTransform(inverse)
    const end = new DOMPoint(rect.right, rect.bottom).matrixTransform(inverse)
    left = Math.min(left, start.x)
    top = Math.min(top, start.y)
    right = Math.max(right, end.x)
    bottom = Math.max(bottom, end.y)
  }
  if (right <= left) return
  const width = right - left + 2 * MARGIN
  svg.setAttribute('viewBox', [left - MARGIN, top - MARGIN, width, bottom - top + 2 * MARGIN].join(' '))
  svg.style.maxWidth = width + 'px'
}
