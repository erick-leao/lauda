// O acabamento do Lauda sobre o desenho do Mermaid: cantos, etiquetas, pessoas e marcas para o CSS.
import { childrenOf } from '../../domain/operations'
import { kindById } from '../../domain/kinds'
import type { Diagram } from '../../types/mermaid.types'
import { placeC4Title, prepareC4 } from './c4'
import { mapDrawing, type DrawingMap } from './drawing-map'
import { centerText, isClosedGroup, roundedRect, screenToLocal, svgElement } from './geometry'
import { addLinkBadge } from './link-badge'
import { arrangeMindmap } from './mindmap-tree'
import { applyPositions } from './placement'

function roundBoxes(svg: SVGSVGElement) {
  for (const rect of svg.querySelectorAll('rect.label-container,rect.actor,.statediagram-state rect')) {
    if (rect.getAttribute('style')?.includes('dasharray') || rect.hasAttribute('stroke-dasharray')) continue
    const radius = String(Math.min(12, (+rect.getAttribute('height')! || 40) / 3))
    rect.setAttribute('rx', radius)
    rect.setAttribute('ry', radius)
  }
}

/** o fundo do texto de cada ligação, com uma folga em volta */
function fitEdgeLabels(svg: SVGSVGElement) {
  for (const label of svg.querySelectorAll<SVGGElement>('g.label.edgeLabel')) {
    const text = label.querySelector('text')
    const background = label.querySelector(':scope>rect')
    if (!text || !background || !text.textContent!.trim()) continue
    const inverse = screenToLocal(label)
    const rect = text.getBoundingClientRect()
    const start = new DOMPoint(rect.left, rect.top).matrixTransform(inverse)
    const end = new DOMPoint(rect.right, rect.bottom).matrixTransform(inverse)
    const box = { x: start.x - 4, y: start.y - 1, width: end.x - start.x + 8, height: end.y - start.y + 2, rx: 7 }
    for (const [key, value] of Object.entries(box)) background.setAttribute(key, String(value))
  }
}

function markClicks(diagram: Diagram, map: DrawingMap) {
  for (const item of diagram.items) {
    if (item.type !== 'click') continue
    const element = map.nodes.get(item.id) || map.groups.get(item.id)
    if (!element) continue
    element.classList.add('tipd')
    if (item.tip) element.dataset.tip = item.tip
    if (!item.url) continue
    element.dataset.url = item.url
    addLinkBadge(element)
  }
}

/** classes e entidades: cantos redondos na tabela e na última linha */
function roundTables(map: DrawingMap) {
  const redraw = (group: SVGGElement, corners?: 'bottom' | 'none') => {
    const path = roundedRect(group.getBBox(), 10, corners)
    for (const line of group.querySelectorAll(':scope>path')) {
      line.setAttribute('d', path)
      line.removeAttribute('stroke-dasharray')
    }
  }
  for (const element of map.nodes.values()) {
    const table = element.querySelector<SVGGElement>(':scope>g')
    if (!table?.querySelector(':scope>path')) continue
    redraw(table)
    const rows = [...element.querySelectorAll<SVGGElement>(':scope>[class^="row-rect"]')]
    rows.forEach((row, i) => redraw(row, i === rows.length - 1 ? 'bottom' : 'none'))
  }
}

function finishSequence(svg: SVGSVGElement) {
  svg.style.overflow = 'hidden'
  for (const person of svg.querySelectorAll('g.actor-man')) {
    const head = person.querySelector('circle')
    if (!head) continue
    const x = +head.getAttribute('cx')!
    const y = +head.getAttribute('cy')!
    person.querySelectorAll('line,circle').forEach((part) => part.remove())
    person.prepend(
      svgElement('path', {
        class: 'person',
        d: `M${x - 9} ${y + 2}a9 9 0 1 1 18 0a9 9 0 1 1-18 0zM${x - 18} ${y + 33}c0-12 8-17 18-17s18 5 18 17z`,
      }),
    )
  }
  for (const note of svg.querySelectorAll('rect.note')) {
    note.setAttribute('rx', '8')
    note.setAttribute('ry', '8')
  }
}

export function finishDrawing(svg: SVGSVGElement, diagram: Diagram): DrawingMap {
  const { kind } = diagram
  svg.removeAttribute('height')
  svg.classList.add('dgv')
  // A animação de uma ligação está escrita no documento: anda também com os efeitos de animação do sistema
  // desligados, comum no Windows. O Mermaid já faz assim com as linhas, mas esconde a bolinha do passo a passo.
  svg.querySelector('style.edge-step-style')?.remove()
  if (kind === 'c4') prepareC4(svg, diagram)
  const map = mapDrawing(svg, diagram)
  roundBoxes(svg)
  map.nodes.forEach((element, id) => element.classList.add('nd', 'k-' + diagram.nodes.get(id)?.shape))
  fitEdgeLabels(svg)
  if (kind === 'flow') svg.querySelectorAll('.k-bang,.k-cloud').forEach((node) => centerText(svg, node))
  map.groups.forEach((element, id) => {
    element.classList.add('grp')
    if (!isClosedGroup(element)) return
    element.classList.add('shut')
    if (!childrenOf(diagram, id).length) element.classList.add('void')
  })
  // a dica é a nossa, não a do navegador
  svg.querySelectorAll('g.node[title]').forEach((node) => node.removeAttribute('title'))
  markClicks(diagram, map)
  if (kind === 'class' || kind === 'er') roundTables(map)
  if (kind === 'seq') finishSequence(svg)
  if (kind === 'gantt') svg.style.overflow = 'hidden'
  for (const event of svg.querySelectorAll('.timeline-node')) {
    const box = event.querySelector('path')!
    box.setAttribute('d', roundedRect(box.getBBox(), 10))
  }
  if (kind === 'mind') arrangeMindmap(svg, diagram, map)
  // no C4 as ligações são sempre traçadas aqui: as do Mermaid passam por cima dos textos
  if (kind === 'c4' || (diagram.positions && kindById(kind).movable)) applyPositions(svg, diagram, map)
  if (kind === 'c4') placeC4Title(svg)
  return map
}
