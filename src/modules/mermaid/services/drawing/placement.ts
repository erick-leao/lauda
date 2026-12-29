// Aplica as posições livres, guardadas no comentário "%% layout", sobre o desenho do Mermaid.
import { childrenOf, edgesOf, type Box } from '../../domain/operations'
import type { Diagram, EdgeItem } from '../../types/mermaid.types'
import type { DrawingMap, EdgeDrawing } from './drawing-map'
import { boxesOf, fitViewBox, isClosedGroup, moveBy, svgElement, translate } from './geometry'
import { addLinkBadge } from './link-badge'
import { markerSize, routeBetween, type Pair, type Route } from './routes'

const EDGE_SPACING = 16

export function applyPositions(svg: SVGSVGElement, diagram: Diagram, map: DrawingMap) {
  const positions = diagram.positions!
  const boxes = boxesOf(svg, map)
  const toScreen = svg.getScreenCTM()!
  /** um ponto do desenho nas medidas de um elemento */
  const toLocal = (element: Element, x: number, y: number) =>
    new DOMPoint(x, y).matrixTransform((element as SVGGElement).getScreenCTM()!.inverse().multiply(toScreen))

  const moves: Record<string, Pair> = {}

  function moveNodes() {
    for (const [id, element] of [...map.nodes, ...map.groups]) {
      const to = positions[id]
      if (!to || !isClosedGroup(element)) continue
      const move: Pair = [to.x - boxes[id].x, to.y - boxes[id].y]
      moves[id] = move
      if (move[0] || move[1]) moveBy(element, ...move)
      Object.assign(boxes[id], { x: to.x, y: to.y })
    }
  }

  /** o grupo acompanha o que está dentro dele */
  function wrapGroup(id: string, element: SVGGElement) {
    const rect = element.querySelector('rect')
    if (isClosedGroup(element) || !rect) return
    const label = element.querySelector<SVGGElement>('.cluster-label')
    const labelWidth = label ? label.getBBox().width : 0
    const inside = childrenOf(diagram, id)
      .map((child) => boxes[child])
      .filter(Boolean)
    if (!inside.length) return

    let left = Math.min(...inside.map((box) => box.x - box.width / 2)) - 22
    let right = Math.max(...inside.map((box) => box.x + box.width / 2)) + 22
    const top = Math.min(...inside.map((box) => box.y - box.height / 2)) - 40
    const bottom = Math.max(...inside.map((box) => box.y + box.height / 2)) + 22
    const missing = (labelWidth + 28 - (right - left)) / 2
    if (missing > 0) {
      left -= missing
      right += missing
    }
    const width = right - left
    const height = bottom - top
    const corner = toLocal(element, left, top)
    for (const [key, value] of Object.entries({ x: corner.x, y: corner.y, width, height }))
      rect.setAttribute(key, String(value))
    label?.setAttribute('transform', translate(corner.x + width / 2 - labelWidth / 2 - label.getBBox().x, corner.y + 5))
    boxes[id] = { x: (left + right) / 2, y: (top + bottom) / 2, width, height, isGroup: true }
    const badge = element.querySelector('.gobadge')
    if (badge) {
      badge.remove()
      addLinkBadge(element)
    }
  }

  /** uma ligação do objeto com ele mesmo só anda junto */
  function moveLoop(edge: EdgeItem, drawing: EdgeDrawing) {
    const move = moves[edge.from]
    if (!move) return
    for (const part of [...drawing.paths, drawing.label]) if (part) moveBy(part, ...move)
    for (const label of svg.querySelectorAll(`.edgeLabel[id*="${CSS.escape(edge.from)}---"]`)) moveBy(label, ...move)
  }

  const depthOf = (id: string) => {
    let depth = 0
    for (let above = diagram.parents.get(id); above; above = diagram.parents.get(above)) depth++
    return depth
  }

  const animationDots = [...svg.querySelectorAll('.edge-step-dot')]
  const animationBadges = [...svg.querySelectorAll('.edge-step-badge')]

  /** a bolinha, o número e o rastro das ligações animadas */
  function moveAnimation(edge: EdgeItem, path: SVGPathElement, parts: Element[], route: Route, origin: DOMPoint) {
    if (!parts.length) return
    const layer = svgElement('g')
    if (origin.x || origin.y) layer.setAttribute('transform', translate(origin.x, origin.y))
    path.after(layer)
    for (const part of parts) {
      layer.append(part)
      if (part.nodeName === 'path') part.setAttribute('d', route.path)
      part.setAttribute('transform', `translate(${route.start}) scale(0)`)
      part.querySelector('animateMotion')?.setAttribute('path', route.path)
    }
    const dot = parts.find((part) => part.nodeName === 'circle')
    const badge = dot && animationBadges[animationDots.indexOf(dot)]
    if (!badge) return
    const at = path.getPointAtLength(path.getTotalLength() * (edge.label ? 0.22 : 0.5))
    const toSvg = svg.getScreenCTM()!.inverse().multiply(path.getScreenCTM()!)
    const { x, y } = new DOMPoint(at.x, at.y).matrixTransform(toSvg)
    const local = toLocal(badge.parentNode as Element, x, y)
    badge.setAttribute('transform', translate(local.x, local.y))
  }

  const terminals = [...svg.querySelectorAll('.edgeTerminals')]

  /** os números de cada lado, nas classes; vêm na ordem das ligações que têm */
  function moveCounts(edge: EdgeItem, route: Route) {
    const ends: [string | undefined, Pair, number][] = [
      [edge.fromCount, route.start, 1],
      [edge.toCount, route.end, -1],
    ]
    for (const [count, [x, y], side] of ends) {
      const terminal = count && terminals.shift()
      if (!terminal) continue
      const inward = route.sign * side
      const at = route.isHorizontal ? [x + inward * 14, y - 16] : [x + 12, y + inward * 12]
      const local = toLocal(terminal.parentNode as Element, at[0], at[1])
      terminal.setAttribute('transform', translate(local.x, local.y))
      terminal.querySelector('.inner')?.removeAttribute('transform')
    }
  }

  function moveEdge(edge: EdgeItem, drawing: EdgeDrawing, from: Box, to: Box, offset: number) {
    const path = drawing.paths[0]
    const route = routeBetween(from, to, {
      startTrim: markerSize(path.getAttribute('marker-start')),
      endTrim: markerSize(path.getAttribute('marker-end')),
      offset,
      curve: edge.props?.curve,
    })
    const origin = toLocal(path.parentNode as Element, 0, 0)
    const animation: Element[] = []
    for (
      let next = path.nextElementSibling;
      next && /edge-step/.test(next.getAttribute('class') || '');
      next = next.nextElementSibling
    )
      animation.push(next)
    path.setAttribute('d', route.path)
    if (origin.x || origin.y) path.setAttribute('transform', translate(origin.x, origin.y))
    else path.removeAttribute('transform')
    moveAnimation(edge, path, animation, route, origin)
    if (drawing.label) {
      const local = toLocal(drawing.label.parentNode as Element, ...route.middle)
      drawing.label.setAttribute('transform', translate(local.x, local.y))
    }
    if (diagram.kind === 'class') moveCounts(edge, route)
  }

  function moveEdges() {
    const edges = edgesOf(diagram)
    const pairOf = (edge: EdgeItem) => [edge.from, edge.to].sort().join('|')
    const total: Record<string, number> = {}
    for (const edge of edges) total[pairOf(edge)] = (total[pairOf(edge)] || 0) + 1
    const seen: Record<string, number> = {}
    map.edges.forEach((drawing, i) => {
      const edge = edges[i]
      const from = boxes[edge.from]
      const to = boxes[edge.to]
      if (!from || !to || !drawing.paths.length) return
      if (edge.from === edge.to) {
        moveLoop(edge, drawing)
        return
      }
      const pair = pairOf(edge)
      const index = (seen[pair] = (seen[pair] ?? -1) + 1)
      moveEdge(edge, drawing, from, to, (index - (total[pair] - 1) / 2) * EDGE_SPACING)
    })
  }

  moveNodes()
  // do grupo mais fundo para fora
  for (const [id, element] of [...map.groups].sort((a, b) => depthOf(b[0]) - depthOf(a[0]))) wrapGroup(id, element)
  moveEdges()
  fitViewBox(svg)
}
