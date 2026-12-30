// Liga cada pedaço do desenho que o Mermaid fez ao objeto do código.
import { edgesOf } from '../../domain/operations'
import { END_ID, START_ID } from '../../domain/read/state'
import type { Diagram, EdgeItem, KindId } from '../../types/mermaid.types'
import { c4EdgeId } from './c4'

export interface EdgeDrawing {
  /** uma ligação de um objeto com ele mesmo tem mais de um traço */
  paths: SVGPathElement[]
  label?: SVGGElement
}

export interface DrawingMap {
  nodes: Map<string, SVGGElement>
  /** na ordem das ligações no código */
  edges: EdgeDrawing[]
  groups: Map<string, SVGGElement>
}

/** o Mermaid põe o nome do desenho na frente de cada id */
const withoutPrefix = (id: string) => (id || '').replace(/^mm\d+-/, '')

const NODE_IDS: Partial<Record<KindId, RegExp>> = {
  flow: /^flowchart-(.+)-\d+$/,
  state: /^state-(.+)-\d+$/,
  class: /^classId-(.+)-\d+$/,
  er: /^entity-(.+)-\d+$/,
  mind: /^(node_\d+)$/,
  c4: /^(.+)$/,
}

function nodeIdOf(kind: KindId, element: Element) {
  const id = NODE_IDS[kind] && withoutPrefix(element.id).match(NODE_IDS[kind])?.[1]
  if (kind === 'state' && id === 'root_start') return START_ID
  if (kind === 'state' && id === 'root_end') return END_ID
  return id
}

const all = <T extends Element = SVGGElement>(svg: Element, selector: string) => [...svg.querySelectorAll<T>(selector)]

function mapSequence(svg: SVGSVGElement, diagram: Diagram): DrawingMap {
  const nodes = new Map<string, SVGGElement>()
  for (const rect of all(svg, 'rect.actor-top')) nodes.set(rect.getAttribute('name')!, rect.parentNode as SVGGElement)
  for (const person of all(svg, 'g.actor-man.actor-top')) nodes.set(person.getAttribute('name')!, person)
  const labels = all(svg, '.messageText')
  const lines = all<SVGPathElement>(svg, '.messageLine0,.messageLine1')
  const edges = edgesOf(diagram).map((_, i) => ({ paths: lines[i] ? [lines[i]] : [], label: labels[i] }))
  return { nodes, edges, groups: new Map() }
}

const LOOP_PREFIX: Partial<Record<KindId, string>> = { flow: '', state: 'state-', class: 'classId-', er: 'entity-' }

/** o nome que o Mermaid dá ao traço de uma ligação */
function isPathOf(kind: KindId, id: string, edge: EdgeItem, index: number) {
  if (kind === 'flow') return id.startsWith(`L_${edge.from}_${edge.to}_`)
  if (kind === 'state') return id === `edge${index}`
  if (kind === 'c4') return id === c4EdgeId(index)
  if (kind === 'class') return id === `id_${edge.from}_${edge.to}_${index + 1}`
  return id.endsWith(`_${index}`)
}

function mapEdges(svg: SVGSVGElement, diagram: Diagram): EdgeDrawing[] {
  if (diagram.kind === 'mind') return []
  const paths = all<SVGPathElement>(svg, 'path[data-edge]')
  const used = new Set<SVGPathElement>()
  const labels: Record<string, SVGGElement> = {}
  for (const label of all(svg, '.edgeLabel>.label[data-id]'))
    labels[label.dataset.id!] = label.parentNode as SVGGElement
  const looseLabels = all(svg, 'g.label.edgeLabel[id]')
  const labelOf = (id: string) => labels[id] || looseLabels.find((label) => label.id.endsWith('-' + id))

  return edgesOf(diagram).map((edge, i) => {
    let own: SVGPathElement[] = []
    if (edge.edgeId)
      own = paths.filter(({ dataset: { id } }) => id === edge.edgeId || id!.startsWith(edge.edgeId + '-cyclic'))
    else if (edge.from === edge.to && diagram.kind !== 'c4')
      own = paths.filter(
        ({ dataset: { id } }) => id!.startsWith(LOOP_PREFIX[diagram.kind] + edge.from) && /cyclic-special/.test(id!),
      )
    if (!own.length) {
      const path = paths.find((p) => !used.has(p) && isPathOf(diagram.kind, p.dataset.id!, edge, i))
      if (path) own = [path]
    }
    for (const path of own) used.add(path)
    const labelled = own.find((path) => /mid$/.test(path.dataset.id!)) || own[0]
    return { paths: own, label: labelled && labelOf(labelled.dataset.id!) }
  })
}

export function mapDrawing(svg: SVGSVGElement, diagram: Diagram): DrawingMap {
  if (diagram.kind === 'seq') return mapSequence(svg, diagram)
  const nodes = new Map<string, SVGGElement>()
  const groups = new Map<string, SVGGElement>()
  for (const element of all(svg, 'g.node')) {
    const id = nodeIdOf(diagram.kind, element)
    if (id && diagram.nodes.has(id)) nodes.set(id, element)
  }
  if (diagram.groups.size)
    for (const element of all(svg, 'g.cluster,g.node')) {
      const id = withoutPrefix(element.id)
      if (diagram.groups.has(id)) groups.set(id, element)
    }
  return { nodes, edges: mapEdges(svg, diagram), groups }
}
