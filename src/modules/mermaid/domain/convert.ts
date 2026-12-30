// Troca o tipo do diagrama sem perder o conteúdo: tira dele os objetos e as ligações e monta o outro tipo.
import { t } from '@/config/i18n'
import type { Diagram, DiagramNode, EditableKind, KindId } from '../types/mermaid.types'
import { isElement, partsOf } from './c4'
import { parseDiagram, writeDiagram } from './diagram'
import { kindById, kindOf, today } from './kinds'
import { connect, edgesOf, newNodeId } from './operations'
import { isEditable } from './read'
import { START_ID } from './read/state'
import { BRACKETS, FLOW_SHAPES } from './shapes'

interface Graph {
  nodes: { id: string; text: string; shape?: string }[]
  edges: { from: string; to: string; label: string }[]
}

function graphOfMindmap(diagram: Diagram): Graph {
  const graph: Graph = { nodes: [], edges: [] }
  const path: string[] = []
  for (const { id, text, level = 0 } of diagram.nodes.values()) {
    graph.nodes.push({ id, text })
    path[level] = id
    if (level) graph.edges.push({ from: path[level - 1], to: id, label: '' })
  }
  return graph
}

function graphOfDiagram(diagram: Diagram): Graph {
  if (diagram.kind === 'mind') return graphOfMindmap(diagram)
  // ligação com um grupo vira ligação com o primeiro objeto dele
  const nodeAt = (id: string) => (diagram.nodes.has(id) ? id : [...(diagram.members.get(id) ?? [])][0])
  return {
    nodes: [...diagram.nodes.values()]
      .filter((node) => !node.id.startsWith('[*]'))
      .map(({ id, text, shape }) => ({ id, text: text || id, shape })),
    edges: edgesOf(diagram)
      .filter((edge) => !edge.from.startsWith('[*]') && !edge.to.startsWith('[*]'))
      .map((edge) => ({ from: nodeAt(edge.from), to: nodeAt(edge.to), label: edge.label }))
      .filter((edge) => edge.from && edge.to),
  }
}

const GANTT_SETTINGS = /^(section|title|dateFormat|axisFormat|excludes|todayMarker|tickInterval|%%)/

/** os textos dos tipos que o editor não abre: tarefas, fatias e fatos */
function textsOf(kind: KindId, source: string): string[] {
  const lines = source
    .split('\n')
    .slice(1)
    .map((line) => line.trim())
    .filter(Boolean)
  const texts = (line: string): (string | undefined)[] => {
    if (kind === 'pie') return [line.match(/^"([^"]+)"\s*:/)?.[1]]
    if (kind === 'gantt') return GANTT_SETTINGS.test(line) ? [] : [line.match(/^([^:]+?)\s*:/)?.[1]]
    if (kind === 'time' && !/^(title|section)/.test(line))
      return line
        .split(':')
        .slice(1)
        .map((fact) => fact.trim())
    return []
  }
  return lines.flatMap(texts).filter((text): text is string => !!text)
}

function graphOf(source: string): Graph {
  const kind = kindOf(source)
  if (isEditable(kind)) return graphOfDiagram(parseDiagram(source))
  const nodes = textsOf(kind, source).map((text, i) => ({ id: 'n' + i, text }))
  // as fatias de uma pizza não têm ordem; tarefas e fatos têm
  const edges = kind === 'pie' ? [] : nodes.slice(1).map((node, i) => ({ from: nodes[i].id, to: node.id, label: '' }))
  return { nodes, edges }
}

/** o texto como um nome: "pão de queijo" vira PaoDeQueijo */
function toName(text: string) {
  const name = text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join('')
  return /^[A-Za-z]/.test(name) ? name.slice(0, 28) : 'Item' + name
}

const clean = (text: string) => text.replace(/[\n:;"]/g, ' ').trim()

type GraphKind = Exclude<EditableKind, 'mind'>

const EMPTY_DIAGRAM: Record<GraphKind, string> = {
  flow: 'flowchart LR',
  seq: 'sequenceDiagram',
  state: 'stateDiagram-v2\n  direction LR',
  class: 'classDiagram',
  er: 'erDiagram',
  c4: 'C4Context',
}

const MAIN_SHAPE: Record<GraphKind, string> = {
  flow: 'round',
  seq: 'participant',
  state: 'state',
  class: 'class',
  er: 'entity',
  c4: 'System',
}

function flowShapeOf(shape = '') {
  if (FLOW_SHAPES[shape]) return shape
  if (isElement(shape)) {
    const { level, form } = partsOf(shape)
    if (level === 'Person') return 'stadium'
    return { '': 'rect', Db: 'cyl', Queue: 'h-cyl' }[form]
  }
  return shape === 'choice' ? 'diamond' : MAIN_SHAPE.flow
}

function c4ShapeOf(shape = '') {
  if (/cyl|disk/.test(shape)) return shape === 'h-cyl' ? 'SystemQueue' : 'SystemDb'
  return shape === 'actor' || shape === 'person' ? 'Person' : MAIN_SHAPE.c4
}

function shapeIn(to: GraphKind, shape?: string) {
  if (to === 'flow') return flowShapeOf(shape)
  if (to === 'c4') return c4ShapeOf(shape)
  if (to === 'seq') return shape && isElement(shape) && partsOf(shape).level === 'Person' ? 'actor' : MAIN_SHAPE.seq
  return MAIN_SHAPE[to]
}

const firstNode = ({ nodes, edges }: Graph) =>
  nodes.find((node) => !edges.some((edge) => edge.to === node.id)) || nodes[0]

/** o texto vai entre aspas: aceita linhas e sinais */
const takesAnyText = (kind: GraphKind) => kind === 'flow' || kind === 'c4'

function toEditable(graph: Graph, to: GraphKind) {
  const diagram = parseDiagram(EMPTY_DIAGRAM[to])
  const newIds: Record<string, string> = {}
  for (const { id: oldId, text, shape } of graph.nodes) {
    let id: string
    if (to === 'flow') id = newNodeId(diagram)
    else {
      const name = to === 'er' ? toName(text).toUpperCase() : toName(text)
      id = name
      for (let n = 2; diagram.nodes.has(id); n++) id = name + n
    }
    newIds[oldId] = id
    const node: DiagramNode = {
      id,
      text: takesAnyText(to) ? text : clean(text),
      shape: shapeIn(to, shape),
      members: [],
      declared: true,
    }
    node.longForm = to === 'flow' && !BRACKETS[node.shape]
    node.labelled = (to === 'class' || to === 'er') && node.text !== id
    diagram.nodes.set(id, node)
    diagram.items.push({ type: 'node', id })
  }
  if (to === 'state') diagram.items.push({ type: 'edge', from: START_ID, to: newIds[firstNode(graph).id], label: '' })
  const usualLabel = { er: t('tem'), seq: t('Mensagem'), c4: t('Usa') }[to as string] ?? ''
  for (const { from, to: target, label } of graph.edges) {
    const index = connect(diagram, newIds[from], newIds[target])!
    const edge = edgesOf(diagram)[index]
    edge.label = takesAnyText(to) ? label || usualLabel : clean(label || usualLabel)
  }
  return writeDiagram(diagram)
}

function toMindmap(graph: Graph) {
  const lines = ['mindmap']
  const seen = new Set<string>()
  const textOf = (text: string) =>
    clean(text)
      .replace(/[()[\]{}]/g, ' ')
      .trim() || t('Ideia')
  const add = (id: string, depth: number) => {
    if (seen.has(id)) return
    seen.add(id)
    const text = textOf(graph.nodes.find((node) => node.id === id)!.text)
    lines.push('  '.repeat(depth + 1) + (depth ? text : `root((${text}))`))
    for (const edge of graph.edges) if (edge.from === id) add(edge.to, depth + 1)
  }
  add(firstNode(graph).id, 0)
  for (const { id } of graph.nodes) add(id, 1)
  return lines.join('\n')
}

function toGantt({ nodes }: Graph) {
  const tasks = nodes.map(({ text }, i) => {
    const start = i ? `after t${i - 1}` : today()
    return `  ${clean(text).replace(/[,#]/g, ' ')} :t${i}, ${start}, 3d`
  })
  return ['gantt', '  dateFormat YYYY-MM-DD', '  axisFormat ' + t('%d/%m'), '  section ' + t('Etapas'), ...tasks].join(
    '\n',
  )
}

export function convertDiagram(source: string, to: KindId): string {
  const graph = graphOf(source)
  if (!graph.nodes.length) return kindById(to).template
  if (to === 'mind') return toMindmap(graph)
  if (isEditable(to)) return toEditable(graph, to)
  if (to === 'pie') return ['pie showData', ...graph.nodes.map(({ text }) => `  "${clean(text)}" : 10`)].join('\n')
  if (to === 'time')
    return ['timeline', ...graph.nodes.map(({ text }, i) => `  ${t('Etapa')} ${i + 1} : ${clean(text)}`)].join('\n')
  return toGantt(graph)
}
