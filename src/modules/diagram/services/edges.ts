// As ligações no desenho: onde começam e terminam, a área em que o mouse as pega e o traço de uma que está nascendo.
import { screenToLocal, type Box, type DrawingMap, type Point } from '@/modules/mermaid'
import type { EdgeGeometry, Side } from '../types/diagram-editor.types'
import { SIDES } from './placement'

export function measureEdges(svg: SVGSVGElement, map: DrawingMap): (EdgeGeometry | null)[] {
  const inverse = screenToLocal(svg)
  const pointAt = (path: SVGPathElement, length: number): Point => {
    const { x, y } = path.getPointAtLength(length)
    const point = new DOMPoint(x, y).matrixTransform(inverse.multiply(path.getScreenCTM()!))
    return { x: point.x, y: point.y }
  }
  return map.edges.map(({ paths }) => {
    if (!paths.length) return null
    const [first] = paths
    const last = paths.at(-1)!
    // de um objeto para ele mesmo são vários traços: o meio é o começo do que fica no meio
    const middle = paths[paths.length >> 1]
    return {
      start: pointAt(first, 0),
      end: pointAt(last, last.getTotalLength()),
      middle: pointAt(middle, paths.length > 1 ? 0 : first.getTotalLength() / 2),
    }
  })
}

/** a linha é fina demais para o mouse: uma cópia larga e invisível o recebe no lugar dela */
export function addHitAreas(map: DrawingMap) {
  map.edges.forEach(({ paths, label }, index) => {
    for (const path of paths) {
      const area = path.cloneNode() as SVGPathElement
      for (const name of ['id', 'marker-start', 'marker-end', 'data-edge', 'style']) area.removeAttribute(name)
      area.setAttribute('class', 'hit')
      area.dataset.i = String(index)
      path.after(area)
    }
    if (label && paths.length) label.dataset.i = String(index)
  })
}

/** a ligação debaixo do ponteiro */
export const edgeIndexAt = (target: Element | null) => {
  const element = target?.closest<SVGElement>('[data-i]')
  return element ? Number(element.dataset.i) : null
}

/** o ponto da borda da caixa em que a linha que vem de fora encosta */
export function borderPoint(box: Box, from: Point): Point {
  const x = from.x - box.x
  const y = from.y - box.y
  const reach = Math.max(Math.abs(x) / (box.width / 2), Math.abs(y) / (box.height / 2)) || 1
  return { x: box.x + x / reach, y: box.y + y / reach }
}

/** uma curva que sai reta do lado do objeto, ou uma reta quando não há lado */
export function linkPath(start: Point, end: Point, side?: Side) {
  if (!side) return `M${start.x} ${start.y}L${end.x} ${end.y}`
  const direction = SIDES[side]
  const isHorizontal = direction.x !== 0
  const bend = Math.max(24, Math.abs(isHorizontal ? end.x - start.x : end.y - start.y) / 2)
  const leave = `${start.x + direction.x * bend} ${start.y + direction.y * bend}`
  const arrive = `${end.x - direction.x * bend} ${end.y - direction.y * bend}`
  return `M${start.x} ${start.y}C${leave} ${arrive} ${end.x} ${end.y}`
}

export const dotPath = ({ x, y }: Point) => `M${x - 4} ${y}a4 4 0 1 0 8 0a4 4 0 1 0-8 0`
