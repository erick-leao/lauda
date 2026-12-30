// O que só o C4 tem: níveis, detalhes dos objetos e a ordem em que o Mermaid os arruma em linhas.
import type { Diagram, DiagramGroup, DiagramItem, DiagramNode, EdgeItem } from '../../types/mermaid.types'
import { headerOf, partsOf, readStatement, shapeFrom, type C4Header } from '../c4'
import { ungroup } from './groups'

export function setC4Header(diagram: Diagram, header: C4Header) {
  diagram.header = diagram.header.replace(/^\w+/, header)
}

/** em cada nível, o tipo que um grupo novo recebe e o objeto que costuma estar dentro dele */
const USUAL: Record<C4Header, { boundary: string; shape: string }> = {
  C4Context: { boundary: 'Enterprise_Boundary', shape: 'System' },
  C4Container: { boundary: 'System_Boundary', shape: 'Container' },
  C4Component: { boundary: 'Container_Boundary', shape: 'Component' },
  C4Dynamic: { boundary: 'Boundary', shape: 'Container' },
  C4Deployment: { boundary: 'Deployment_Node', shape: 'Container' },
}
export const usualBoundary = (diagram: Diagram) => USUAL[headerOf(diagram)].boundary
export const usualShape = (diagram: Diagram) => USUAL[headerOf(diagram)].shape

/** pessoas e sistemas não nascem dentro do limite de um sistema: sobem para o grupo de fora */
export function boundaryFor(diagram: Diagram, shape: string, group: string | null): string | null {
  let home = group
  const isInsideSystem = () => /^(System|Container)_Boundary$/.test(diagram.groups.get(home!)?.shape ?? '')
  while (home && /^(Person|System)/.test(shape) && isInsideSystem()) home = diagram.parents.get(home) ?? null
  return home
}

export interface C4Details {
  text: string
  technology: string
  description: string
}

/** o nome, a tecnologia e a descrição de um objeto, de um grupo ou de uma ligação */
export function setC4Details(target: DiagramNode | DiagramGroup | EdgeItem, { text, ...details }: C4Details) {
  if ('label' in target) target.label = text
  else if ('title' in target) target.title = text
  else target.text = text
  Object.assign(target, details)
}

export function setExternal(diagram: Diagram, id: string, isExternal: boolean) {
  const node = diagram.nodes.get(id)
  if (node) node.shape = shapeFrom({ ...partsOf(node.shape), isExternal })
}

/** o Mermaid não desenha um grupo vazio: ele sai junto com o último objeto */
export function removeEmptyGroups(diagram: Diagram) {
  const used = new Set<string>()
  for (const id of diagram.nodes.keys())
    for (let group = diagram.parents.get(id); group; group = diagram.parents.get(group)) used.add(group)
  for (const id of [...diagram.groups.keys()]) if (!used.has(id)) ungroup(diagram, id)
}

// ---- a arrumação automática: objetos em linhas, na ordem do código

const USUAL_ROW = 4

const layoutItem = (diagram: Diagram) =>
  diagram.items.findLast(
    (item): item is Extract<DiagramItem, { type: 'raw' }> =>
      item.type === 'raw' && /^UpdateLayoutConfig\b/.test(item.text),
  )

/** quantos objetos e quantos grupos por linha; aqui o Mermaid olha a ordem, e não o nome */
const layoutOf = (diagram: Diagram) =>
  readStatement(layoutItem(diagram)?.text ?? '')?.args.map(({ value }) => Number(value)) ?? []

export const objectsPerRow = (diagram: Diagram) => layoutOf(diagram)[0] || USUAL_ROW

export function setObjectsPerRow(diagram: Diagram, count: number) {
  const groups = layoutOf(diagram)[1] || 2
  const text = `UpdateLayoutConfig($c4ShapeInRow="${count}", $c4BoundaryInRow="${groups}")`
  const item = layoutItem(diagram)
  if (item) item.text = text
  else diagram.items.push({ type: 'raw', text })
}

/** onde começa e termina, no código, um objeto ou um grupo com tudo o que há nele */
function blockOf({ items }: Diagram, id: string): [start: number, end: number] {
  const start = items.findIndex((item) => (item.type === 'node' || item.type === 'group') && item.id === id)
  const end = items.findIndex((item) => item.type === 'end' && item.id === id)
  return [start, Math.max(start, end) + 1]
}

/** troca de lugar com o vizinho: os objetos entre si e os grupos entre si; diz se havia vizinho */
export function shiftInRow(diagram: Diagram, id: string, by: -1 | 1) {
  const { items, parents, groups } = diagram
  const siblings = items.flatMap((item) => (item.type === 'node' || item.type === 'group' ? [item.id] : []))
  const ofSameKind = siblings.filter(
    (other) => groups.has(other) === groups.has(id) && parents.get(other) === parents.get(id),
  )
  const neighbor = ofSameKind[ofSameKind.indexOf(id) + by]
  if (neighbor === undefined) return false
  const [start, end] = blockOf(diagram, by > 0 ? id : neighbor)
  const [nextStart, nextEnd] = blockOf(diagram, by > 0 ? neighbor : id)
  diagram.items = [
    ...items.slice(0, start),
    ...items.slice(nextStart, nextEnd),
    ...items.slice(end, nextStart),
    ...items.slice(start, end),
    ...items.slice(nextEnd),
  ]
  return true
}
