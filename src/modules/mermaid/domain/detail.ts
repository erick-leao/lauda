// O diagrama que mostra um objeto do C4 por dentro: os contêineres de um sistema, os componentes de um contêiner.
import { t } from '@/config/i18n'
import type { Diagram, DiagramItem, EdgeItem } from '../types/mermaid.types'
import { isElement, partsOf } from './c4'
import { parseDiagram, writeDiagram } from './diagram'
import { addNode, edgesOf, setClick, usualBoundary } from './operations'

export interface Detail {
  title: string
  source: string
}

/** um componente por dentro são as classes dele */
function classesOf(text: string) {
  const inside = parseDiagram('classDiagram')
  addNode(inside, 'class', text)
  return writeDiagram(inside)
}

/** o objeto vira um limite com uma parte nova, e os vizinhos dele continuam ligados a ela */
function partsInside(diagram: Diagram, id: string, header: string, shape: string) {
  const inside = parseDiagram(header)
  const relations = edgesOf(diagram).filter(({ from, to }) => from !== to && (from === id || to === id))
  const neighborOf = ({ from, to }: EdgeItem) => (from === id ? to : from)

  const neighbors = [...new Set(relations.map(neighborOf))].filter((other) => diagram.nodes.has(other))
  for (const other of neighbors) inside.nodes.set(other, structuredClone(diagram.nodes.get(other)!))
  inside.groups.set(id, { id, title: diagram.nodes.get(id)!.text, shape: usualBoundary(inside) })
  // quem usa o objeto vem antes dele, e quem ele usa, depois
  const isCaller = (other: string) => relations.some(({ from }) => from === other)
  const itemsOf = (ids: string[]) => ids.map((other): DiagramItem => ({ type: 'node', id: other }))
  inside.items.push(
    ...itemsOf(neighbors.filter(isCaller)),
    { type: 'group', id },
    { type: 'end', id },
    ...itemsOf(neighbors.filter((other) => !isCaller(other))),
  )
  const part = addNode(inside, shape, undefined, { group: id })
  inside.parents.set(part, id)
  for (const item of diagram.items)
    if (item.type === 'click' && neighbors.includes(item.id)) setClick(inside, item.id, item)

  const swap = (end: string) => (end === id ? part : end)
  for (const relation of relations)
    if (neighbors.includes(neighborOf(relation)))
      inside.items.push({
        ...structuredClone(relation),
        from: swap(relation.from),
        to: swap(relation.to),
        style: undefined,
      })
  return writeDiagram(inside)
}

/** null: uma pessoa ou algo de fora não se abre em partes */
export function detailOf(diagram: Diagram, id: string): Detail | null {
  const node = diagram.kind === 'c4' ? diagram.nodes.get(id) : undefined
  if (!node || !isElement(node.shape)) return null
  const { level, isExternal } = partsOf(node.shape)
  if (level === 'Person' || isExternal) return null
  const name = node.text.replace(/\s*\n\s*/g, ' ').trim() || id
  if (level === 'System')
    return { title: t('{0}: contêineres', name), source: partsInside(diagram, id, 'C4Container', 'Container') }
  if (level === 'Container')
    return { title: t('{0}: componentes', name), source: partsInside(diagram, id, 'C4Component', 'Component') }
  return { title: t('{0}: classes', name), source: classesOf(name) }
}
