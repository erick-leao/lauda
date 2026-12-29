// O mapa mental em árvore, com ramos para os dois lados do centro.
import type { Diagram, Point } from '../../types/mermaid.types'
import { HUES } from '../mermaid.theme'
import type { DrawingMap } from './drawing-map'
import { boxesOf, centerText, fitViewBox, moveBy, roundedRect } from './geometry'

const GAP_BETWEEN_SIBLINGS = 16
const GAP_BETWEEN_LEVELS = 52
const GAP_FROM_ROOT = 64

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)
const gaps = (count: number) => Math.max(0, count - 1) * GAP_BETWEEN_SIBLINGS

export function arrangeMindmap(svg: SVGSVGElement, diagram: Diagram, map: DrawingMap) {
  const ids = [...diagram.nodes.keys()]
  const root = ids[0]
  if (!root) return
  const children: Record<string, string[]> = {}
  const path: string[] = []
  for (const { id, level = 0 } of diagram.nodes.values()) {
    path[level] = id
    children[id] = []
    if (level) children[path[level - 1]].push(id)
  }

  for (const element of map.nodes.values()) {
    const background = element.querySelector<SVGPathElement>('.node-bkg')
    if (!background) continue
    const { x, y, width, height } = background.getBBox()
    background.setAttribute('d', roundedRect({ x: x - 4, y: y - 2, width: width + 8, height: height + 4 }, 11))
    element.querySelectorAll('line').forEach((line) => line.remove())
  }

  const boxes = boxesOf(svg, map)
  if (ids.some((id) => !boxes[id])) return

  /** a altura de cada ideia com tudo o que sai dela */
  const heights: Record<string, number> = {}
  const measure = (id: string): number =>
    (heights[id] = Math.max(boxes[id].height, sum(children[id].map(measure)) + gaps(children[id].length)))
  measure(root)

  // a primeira metade dos ramos vai para a direita e o resto para a esquerda
  const branches = children[root]
  const half = sum(branches.map((id) => heights[id])) / 2
  const right: string[] = []
  const left: string[] = []
  let used = 0
  for (const id of branches) {
    const goesRight = used < half || (branches.length < 3 && !right.length)
    ;(goesRight ? right : left).push(id)
    used += heights[id]
  }

  const hues: Record<string, string> = {}
  const paint = (id: string, hue: string) => {
    hues[id] = hue
    for (const child of children[id]) paint(child, hue)
  }
  branches.forEach((id, i) => paint(id, HUES[(i + 1) % HUES.length]))

  const places: Record<string, Point> = { [root]: { x: 0, y: 0 } }
  const place = (siblings: string[], side: number, x: number, y: number) => {
    let top = y - (sum(siblings.map((id) => heights[id])) + (siblings.length - 1) * GAP_BETWEEN_SIBLINGS) / 2
    for (const id of siblings) {
      places[id] = { x: x + (side * boxes[id].width) / 2, y: top + heights[id] / 2 }
      place(children[id], side, x + side * (boxes[id].width + GAP_BETWEEN_LEVELS), places[id].y)
      top += heights[id] + GAP_BETWEEN_SIBLINGS
    }
  }
  const start = boxes[root].width / 2 + GAP_FROM_ROOT
  place(right, 1, start, 0)
  place(left, -1, -start, 0)

  map.nodes.forEach((element, id) => {
    const to = places[id]
    if (!to) return
    moveBy(element, to.x - boxes[id].x, to.y - boxes[id].y)
    element.style.setProperty('--nh', id === root ? 'var(--ac)' : hues[id])
    element.classList.toggle('mroot', id === root)
    element.dataset.side = to.x < 0 ? 'l' : 'r'
    centerText(svg, element)
  })

  for (const line of svg.querySelectorAll<SVGPathElement>('path[data-edge]')) {
    const match = line.dataset.id!.match(/^edge_(\d+)_(\d+)$/)
    const from = `node_${match?.[1]}`
    const to = `node_${match?.[2]}`
    if (!places[from] || !places[to]) continue
    const side = places[to].x < places[root].x ? -1 : 1
    const x0 = places[from].x + side * (boxes[from].width / 2 - 2)
    const x1 = places[to].x - (side * boxes[to].width) / 2
    const middle = (x0 + x1) / 2
    const y0 = places[from].y
    const y1 = places[to].y
    line.setAttribute('d', `M${x0} ${y0}C${middle} ${y0} ${middle} ${y1} ${x1} ${y1}`)
    line.removeAttribute('transform')
    line.style.setProperty('--nh', hues[to])
  }
  fitViewBox(svg)
}
