import type { Diagram, DiagramItem, EdgeItem, Props } from '../../types/mermaid.types'
import { t } from '@/config/i18n'
import { END_ID, START_ID } from '../read/state'
import { hasProps } from '../text'
import { moveIdea } from './mindmap'

export const edgesOf = (diagram: Diagram) => diagram.items.filter((item) => item.type === 'edge')

// ---- onde uma linha nova entra no código

/** depois do último objeto ou ligação, antes das cores e dos cliques do fim */
function endOfContent({ kind, items }: Diagram) {
  const isFinish = (item: DiagramItem) =>
    item.type === 'style' ||
    item.type === 'click' ||
    (kind === 'c4' && item.type === 'raw' && /^Update/.test(item.text)) ||
    (kind === 'flow' && item.type === 'raw' && /^(classDef|class|linkStyle)\b/.test(item.text))
  let end = items.length
  while (end && isFinish(items[end - 1])) end--
  return end
}

/** no C4 os objetos vêm antes das ligações */
function endOfObjects(diagram: Diagram) {
  const last = diagram.items.findLastIndex((item) => item.type === 'node' || item.type === 'end')
  const firstEdge = diagram.items.findIndex((item) => item.type === 'edge')
  return last >= 0 ? last + 1 : firstEdge >= 0 ? firstEdge : endOfContent(diagram)
}

/** põe linhas no fim de um grupo ou, sem grupo, no fim do diagrama */
export function insertItems(diagram: Diagram, items: DiagramItem[], group?: string | null) {
  const groupEnd = group ? diagram.items.findIndex((item) => item.type === 'end' && item.id === group) : -1
  const end = diagram.kind === 'c4' && items[0]?.type !== 'edge' ? endOfObjects(diagram) : endOfContent(diagram)
  diagram.items.splice(groupEnd >= 0 ? groupEnd : end, 0, ...items)
}

/** o grupo em que cada linha está */
export function groupOfEachItem({ items }: Diagram): (string | undefined)[] {
  const open: string[] = []
  return items.map((item) => {
    if (item.type === 'end') {
      open.pop()
      return open.at(-1)
    }
    const group = open.at(-1)
    if (item.type === 'group') open.push(item.id)
    return group
  })
}

// ---- cor das ligações: linkStyle usa o número de cada uma

const LINK_STYLE = /^linkStyle\s+([\d,\s]+?)\s+([^\d,\s].*)$/

/** troca os números de cada linkStyle; os que ficam sem nenhum saem */
function mapLinkStyles(diagram: Diagram, map: (numbers: number[]) => number[] | undefined) {
  diagram.items = diagram.items.filter((item) => {
    const match = item.type === 'raw' && item.text.match(LINK_STYLE)
    const numbers = match && map(match[1].split(',').map(Number))
    if (!match || !numbers) return true
    item.text = `linkStyle ${numbers.join(',')} ${match[2]}`
    return numbers.length > 0
  })
}

/** faz uma mudança na ordem das ligações sem que elas percam as cores */
export function keepingEdgeColors(diagram: Diagram, change: () => void) {
  const before = edgesOf(diagram)
  change()
  const after = edgesOf(diagram)
  const newIndex = before.map((edge) => after.indexOf(edge))
  if (newIndex.every((to, i) => to === i)) return
  mapLinkStyles(diagram, (numbers) => numbers.map((n) => newIndex[n]).filter((n) => n >= 0))
}

export function edgeColorOf(diagram: Diagram, index: number): string | null | undefined {
  if (diagram.kind === 'c4') return edgesOf(diagram)[index]?.style?.lineColor
  const style = diagram.items.findLast((item) => {
    const numbers = item.type === 'raw' && item.text.match(/^linkStyle\s+(\d[\d,\s]*)/)
    return numbers && numbers[1].split(',').some((n) => +n === index)
  })
  return style?.type === 'raw' ? style.text.match(/stroke:\s*(#\w+)/)?.[1] : null
}

export function setEdgeColor(diagram: Diagram, index: number, color: string | null) {
  if (diagram.kind === 'c4') {
    const edge = edgesOf(diagram)[index]
    const { lineColor: _line, textColor: _text, ...style } = edge.style ?? {}
    edge.style = color ? { lineColor: color, textColor: color, ...style } : style
    return
  }
  mapLinkStyles(diagram, (numbers) => (numbers.includes(index) ? numbers.filter((n) => n !== index) : undefined))
  if (color) diagram.items.push({ type: 'raw', text: `linkStyle ${index} stroke:${color}` })
}

// ---- criar, tirar e mudar

/** liga dois objetos e devolve o número da ligação; no mapa mental, põe uma ideia dentro da outra */
export function connect(diagram: Diagram, from: string, to: string): number | undefined {
  const { kind } = diagram
  if (kind === 'mind') {
    moveIdea(diagram, to, from)
    return
  }
  // nada sai do fim nem chega ao começo
  if (kind === 'state' && (from === END_ID || to === START_ID)) [from, to] = [to, from]
  if (kind === 'c4') {
    // duas ligações na mesma direção seriam desenhadas como uma só
    const existing = edgesOf(diagram).findLastIndex((other) => other.from === from && other.to === to)
    if (existing >= 0) return existing
  }
  const edge: EdgeItem = { type: 'edge', from, to, label: '' }
  if (kind === 'flow') Object.assign(edge, { line: 'solid', start: '', end: '>' })
  if (kind === 'class') Object.assign(edge, { operator: '-->', fromCount: '', toCount: '' })
  if (kind === 'er') Object.assign(edge, { operator: '||--o{', label: t('tem') })
  if (kind === 'seq') Object.assign(edge, { operator: '->>', activation: '', label: t('Mensagem') })
  if (kind === 'c4') Object.assign(edge, { operator: 'Rel', label: t('Usa') })

  // um objeto recém-criado, na última linha, passa a ser escrito junto com a ligação
  const target = diagram.items.findIndex((item) => item.type === 'node' && item.id === to)
  const end = endOfContent(diagram)
  if (kind === 'flow' && target >= 0 && target === end - 1) diagram.items[target] = edge
  else diagram.items.splice(end, 0, edge)
  return edgesOf(diagram).indexOf(edge)
}

export function removeEdge(diagram: Diagram, index: number) {
  const edge = edgesOf(diagram)[index]
  if (!edge) return
  const groups = groupOfEachItem(diagram)
  const at = diagram.items.indexOf(edge)
  const group = groups[at]

  /** o objeto só existe no código por causa desta ligação */
  const wouldVanish = (id: string) => {
    if (!diagram.nodes.has(id) || id.startsWith('[*]')) return false
    return !diagram.items.some((item, i) => {
      const mentions =
        item !== edge &&
        ((item.type === 'node' && item.id === id) || (item.type === 'edge' && (item.from === id || item.to === id)))
      const keepsGroup = diagram.kind !== 'flow' || !group || diagram.parents.get(id) !== group || groups[i] === group
      return mentions && keepsGroup
    })
  }
  const kept = [...new Set([edge.from, edge.to])].filter(wouldVanish)
  keepingEdgeColors(diagram, () =>
    diagram.items.splice(at, 1, ...kept.map((id): DiagramItem => ({ type: 'node', id }))),
  )
}

export function setProp(target: { props?: Props }, key: string, value: string | null | undefined) {
  target.props = { ...target.props }
  if (value == null) delete target.props[key]
  else target.props[key] = value
}

/** animação e curva: precisam que a ligação tenha um nome */
export function setEdgeProps(diagram: Diagram, index: number, props: Record<string, string | null>) {
  const edge = edgesOf(diagram)[index]
  if (!edge.edgeId) {
    const used = new Set<string | undefined>([
      ...diagram.nodes.keys(),
      ...diagram.groups.keys(),
      ...edgesOf(diagram).map((other) => other.edgeId),
    ])
    let n = 1
    while (used.has('e' + n)) n++
    edge.edgeId = 'e' + n
  }
  for (const [key, value] of Object.entries(props)) setProp(edge, key, value)

  const hasClass = new RegExp(`^class\\s.*\\b${edge.edgeId}\\b`)
  const isUsed = diagram.items.some((item) => item.type === 'raw' && hasClass.test(item.text))
  if (!hasProps(edge.props) && !isUsed) delete edge.edgeId
}

export function flipEdge(diagram: Diagram, index: number) {
  const edge = edgesOf(diagram)[index]
  const hasReturn = edgesOf(diagram).some((other) => other.from === edge.to && other.to === edge.from)
  if (diagram.kind === 'c4' && hasReturn) {
    // trocar as pontas juntaria esta ligação com a de volta: só a seta muda de lado
    edge.operator = edge.operator === 'Rel_Back' ? 'Rel' : 'Rel_Back'
    return
  }
  ;[edge.from, edge.to] = [edge.to, edge.from]
  if (diagram.kind === 'state') {
    if (edge.from === END_ID) edge.from = START_ID
    if (edge.to === START_ID) edge.to = END_ID
    for (const [id, shape] of [
      [START_ID, 'start'],
      [END_ID, 'end'],
    ])
      if (edge.from === id || edge.to === id) diagram.nodes.set(id, { id, text: '', shape })
  }
  if (edge.fromCount || edge.toCount) [edge.fromCount, edge.toCount] = [edge.toCount, edge.fromCount]
}

/** troca a mensagem de lugar com a vizinha e devolve o número novo */
export function shiftEdge(diagram: Diagram, index: number, by: number) {
  const edges = edgesOf(diagram)
  const neighbor = edges[index + by]
  if (!neighbor) return index
  const at = diagram.items.indexOf(edges[index])
  const other = diagram.items.indexOf(neighbor)
  diagram.items[at] = neighbor
  diagram.items[other] = edges[index]
  return index + by
}
