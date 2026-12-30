import { t } from '@/config/i18n'
import type { Diagram, DiagramItem, DiagramNode, StyleItem } from '../../types/mermaid.types'
import { END_ID, START_ID } from '../read/state'
import { partsOf } from '../c4'
import { BRACKETS, FLOW_SHAPES, SHAPE_OPTIONS, TEXTLESS_SHAPES } from '../shapes'
import { escapeRegExp, hasProps } from '../text'
import { removeEmptyGroups } from './c4'
import { edgesOf, insertItems, removeEdge } from './edges'
import { addIdea, removeIdea } from './mindmap'

/** A, B, C… no fluxograma; nos outros tipos, o nome dado com um número se já existir */
export function newNodeId(diagram: Diagram, base = '') {
  const hasNamedGroups = diagram.kind === 'flow' || diagram.kind === 'c4'
  const isUsed = (id: string) => diagram.nodes.has(id) || (hasNamedGroups && diagram.groups.has(id))
  const nameAt = (n: number) => {
    if (diagram.kind !== 'flow') return base + (n ? n + 1 : '')
    return n < 26 ? String.fromCharCode(65 + n) : 'N' + (n - 25)
  }
  let n = 0
  while (isUsed(nameAt(n))) n++
  return nameAt(n)
}

/** na sequência, a ordem das partes só pode mudar se todas estiverem declaradas */
function declareParticipants(diagram: Diagram) {
  const declared = diagram.items.filter((item) => item.type === 'node').length
  if (declared === diagram.nodes.size) return
  diagram.items = [
    ...[...diagram.nodes.keys()].map((id): DiagramItem => ({ type: 'node', id })),
    ...diagram.items.filter((item) => item.type !== 'node'),
  ]
}

/** sequência: muda a ordem das partes no desenho */
export function reorderParticipants(diagram: Diagram, reorder: (ids: string[]) => string[]) {
  declareParticipants(diagram)
  const ids = reorder(diagram.items.flatMap((item) => (item.type === 'node' ? [item.id] : [])))
  let next = 0
  diagram.items = diagram.items.map((item) => (item.type === 'node' ? { ...item, id: ids[next++] } : item))
}

const isDeclared = (diagram: Diagram, id: string) =>
  diagram.items.some((item) => item.type === 'node' && item.id === id)

/** o nome curto que o código usa; o que aparece no desenho é o texto */
function newC4Name(shape: string) {
  const { level, form } = partsOf(shape)
  if (form) return form === 'Db' ? t('banco') : t('fila')
  return { Person: t('pessoa'), System: t('sistema'), Container: t('conteiner'), Component: t('componente') }[level]
}

function newNodeName(diagram: Diagram, shape: string) {
  switch (diagram.kind) {
    case 'state':
      return shape === 'choice' ? t('decisao') : t('Estado§novo')
    case 'class':
      return t('Classe§novo')
    case 'er':
      return t('ENTIDADE')
    case 'seq':
      return shape === 'actor' ? t('Pessoa') : t('Parte')
    case 'c4':
      return newC4Name(shape)
    default:
      return ''
  }
}

interface AddOptions {
  /** mapa mental: a ideia em que a nova entra */
  parent?: string
  /** o grupo em que o objeto entra */
  group?: string | null
}

export function addNode(diagram: Diagram, shape: string, text?: string, { parent, group }: AddOptions = {}) {
  const { kind } = diagram
  if (kind === 'mind') return addIdea(diagram, shape || undefined, text || undefined, parent)
  if (kind === 'state' && (shape === 'start' || shape === 'end')) {
    const id = shape === 'start' ? START_ID : END_ID
    diagram.nodes.set(id, { id, text: '', shape })
    return id
  }
  const id = newNodeId(diagram, newNodeName(diagram, shape))
  const flowText = () => (TEXTLESS_SHAPES.has(shape) ? id : (FLOW_SHAPES[shape]?.name ?? t('Etapa')))
  const c4Text = () => SHAPE_OPTIONS.c4.find((option) => option.id === shape.replace('_Ext', ''))?.name ?? id
  const label = text ?? (kind === 'flow' ? flowText() : kind === 'c4' ? c4Text() : id)
  const node: DiagramNode = {
    id,
    text: kind === 'state' && shape === 'choice' ? '' : label,
    shape,
    members: [],
    declared: true,
    longForm: kind === 'flow' && !BRACKETS[shape],
  }
  if ((kind === 'class' || kind === 'er') && label !== id) node.labelled = true
  diagram.nodes.set(id, node)

  if (kind === 'seq') {
    declareParticipants(diagram)
    const last = diagram.items.findLastIndex((item) => item.type === 'node')
    diagram.items.splice(last + 1, 0, { type: 'node', id })
  } else insertItems(diagram, [{ type: 'node', id }], group)
  return id
}

export function removeNode(diagram: Diagram, id: string) {
  if (diagram.kind === 'mind') {
    removeIdea(diagram, id)
    return
  }
  /** os vizinhos, que não podem sumir junto com as ligações, e o grupo de cada um */
  const neighbors = new Map<string, string | undefined>()
  for (const { from, to } of edgesOf(diagram)) {
    if (from === id) neighbors.set(to, diagram.parents.get(to))
    if (to === id) neighbors.set(from, diagram.parents.get(from))
  }
  for (let i = edgesOf(diagram).length - 1; i >= 0; i--) {
    const { from, to } = edgesOf(diagram)[i]
    if (from === id || to === id) removeEdge(diagram, i)
  }

  const name = escapeRegExp(id)
  const isAboutNode = new RegExp(
    `^(class|click|cssClass)\\s+"?${name}"?\\s|^(Note|note)\\s.*\\b${name}\\b|^(de)?activate\\s+${name}$|^<<.*>>\\s*${name}$`,
    'u',
  )
  diagram.items = diagram.items.filter((item) => {
    if (item.type === 'node' || item.type === 'style' || item.type === 'click') return item.id !== id
    return item.type !== 'raw' || !isAboutNode.test(item.text)
  })
  diagram.nodes.delete(id)
  diagram.parents.delete(id)
  delete diagram.positions?.[id]
  delete diagram.grid?.[id]

  if (diagram.kind === 'c4') {
    removeEmptyGroups(diagram)
    return
  }

  neighbors.forEach((group, other) => {
    const isMentioned = diagram.items.some(
      (item) =>
        ('id' in item && item.id === other) || (item.type === 'edge' && (item.from === other || item.to === other)),
    )
    if (diagram.nodes.has(other) && !other.startsWith('[*]') && !isMentioned)
      insertItems(diagram, [{ type: 'node', id: other }], group)
  })
}

/** troca o nome do objeto em todo o diagrama */
function renameId(diagram: Diagram, id: string, newId: string) {
  // no mesmo lugar da lista: a ordem dos objetos é a do desenho
  diagram.nodes = new Map(
    [...diagram.nodes].map(([key, node]) =>
      key === id ? [newId, { ...node, id: newId, text: newId, labelled: false }] : [key, node],
    ),
  )
  for (const item of diagram.items) {
    if ('id' in item && item.id === id) item.id = newId
    if (item.type !== 'edge') continue
    if (item.from === id) item.from = newId
    if (item.to === id) item.to = newId
  }
  for (const places of [diagram.positions, diagram.grid] as (Record<string, unknown> | null)[]) {
    if (!places?.[id]) continue
    places[newId] = places[id]
    delete places[id]
  }
}

const RESERVED = /^(class|state|end|note|direction|style)$/i

/** muda o texto de um objeto ou o título de um grupo; devolve o nome dele, que pode mudar junto */
export function setText(diagram: Diagram, id: string, text: string): string {
  const newText = text.trim()
  const group = diagram.groups.get(id)
  if (group) {
    if (newText) group.title = newText
    return id
  }
  const node = diagram.nodes.get(id)
  if (!node || !newText) return id
  node.declared = true
  if (diagram.kind === 'seq') declareParticipants(diagram)
  if (!['class', 'er', 'state'].includes(diagram.kind)) {
    node.text = newText
    return id
  }

  if (!isDeclared(diagram, id)) {
    const first = diagram.items[0]
    const afterDirection = first?.type === 'raw' && /^direction/.test(first.text) ? 1 : 0
    diagram.items.splice(afterDirection, 0, { type: 'node', id })
  }
  // nestes tipos o texto é o próprio nome, quando cabe num nome
  const name = newText.replace(/\n/g, ' ')
  if (/^[A-Za-z_]\w*$/.test(name) && !diagram.nodes.has(name) && !RESERVED.test(name)) {
    renameId(diagram, id, name)
    return name
  }
  node.text = name
  node.labelled = name !== id
  return id
}

/** o que só valia para o formato antigo: ícone, imagem, medidas */
const SHAPE_PROPS = ['icon', 'img', 'form', 'pos', 'w', 'h', 'constraint']

export function setShape(diagram: Diagram, id: string, shape: string) {
  const node = diagram.nodes.get(id)
  if (!node) return
  node.shape = shape
  node.declared = true
  if (diagram.kind === 'flow') {
    node.longForm = !BRACKETS[shape]
    for (const key of SHAPE_PROPS) delete node.props?.[key]
  }
  if (diagram.kind === 'seq') declareParticipants(diagram)
  if (diagram.kind === 'state') {
    if (shape === 'state' && !node.text) node.text = id
    if (!isDeclared(diagram, id)) diagram.items.unshift({ type: 'node', id })
  }
}

export function setColor(diagram: Diagram, id: string, color: { fill: string; stroke: string } | null) {
  const old = diagram.items.find((item): item is StyleItem => item.type === 'style' && item.id === id)
  diagram.items = diagram.items.filter((item) => !(item.type === 'style' && item.id === id))
  const css = color ? `fill:${color.fill},stroke:${color.stroke},color:#1d1d1f` : ''
  if (color || hasProps(old?.props)) diagram.items.push({ type: 'style', id, css, props: old?.props })
}

export function setClick(diagram: Diagram, id: string, click: { url?: string; tip?: string; newTab?: boolean } | null) {
  diagram.items = diagram.items.filter((item) => !(item.type === 'click' && item.id === id))
  if (!click?.url && !click?.tip) return
  const { url = '', tip = '', newTab } = click
  diagram.items.push({
    type: 'click',
    id,
    url,
    tip,
    target: url && newTab ? '_blank' : '',
    call: url ? undefined : 'callback',
  })
}
