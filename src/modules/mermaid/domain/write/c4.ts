import type { Diagram, EdgeItem, Props, StyleItem } from '../../types/mermaid.types'
import { hasProps, quote } from '../text'
import { isBoundary, slotsOf } from '../c4'
import { indent, type DiagramWriter } from './writer'

/** um diagrama C4 sem nenhum objeto só é desenhado se tiver alguma instrução: esta é a de costume */
const NOTHING_YET = 'UpdateLayoutConfig($c4ShapeInRow="4", $c4BoundaryInRow="2")'

const writeName = (id: string) => (/^[\p{L}\p{N}_.-]+$/u.test(id) ? id : quote(id))

const writeNamed = (values: Props) =>
  Object.entries(values)
    .filter(([, value]) => value)
    .map(([name, value]) => `$${name}=${quote(value)}`)

/** os textos vão pela ordem, sem os vazios do fim; o resto leva o nome */
function writeTexts(texts: string[]) {
  const last = texts.findLastIndex(Boolean)
  return texts.slice(0, last + 1).map(quote)
}

interface Element {
  id: string
  shape?: string
  technology?: string
  description?: string
  props?: Props
}

function writeElement(element: Element, text: string, link?: string) {
  const { id, shape = 'Boundary', technology = '', description = '', props } = element
  const slots = slotsOf(shape)
  const values: Props = { techn: technology, type: technology, descr: description }
  const inOrder = ['techn', 'type', 'descr'].filter((name) => slots.includes(name))
  // o que não tem lugar na ordem desta palavra
  const others: Props = {}
  if (technology && !slots.includes('techn') && !slots.includes('type'))
    others[isBoundary(shape) ? 'type' : 'techn'] = technology
  if (description && !slots.includes('descr')) others.descr = description
  const { sprite = '', tags = '', ...rest } = props ?? {}
  return `${shape}(${[
    writeName(id),
    quote(text),
    ...writeTexts(inOrder.map((name) => values[name])),
    ...writeNamed({ sprite, tags, link: link ?? '', ...others, ...rest }),
  ].join(', ')})`
}

function writeRelation(edge: EdgeItem) {
  const { operator = 'Rel', order, from, to, label, technology = '', description = '', props } = edge
  return `${operator}(${[
    ...(operator === 'RelIndex' ? [order || '1'] : []),
    writeName(from),
    writeName(to),
    quote(label),
    ...writeTexts([technology, description]),
    ...writeNamed(props ?? {}),
  ].join(', ')})`
}

function writeElementStyle({ id, css, props }: StyleItem) {
  const valueOf = (name: string) => css.match(new RegExp(`(?:^|,)${name}:((?:[^,(]|\\([^)]*\\))*)`))?.[1] ?? ''
  const style = writeNamed({
    bgColor: valueOf('fill'),
    fontColor: valueOf('color'),
    borderColor: valueOf('stroke'),
    ...props,
  })
  return style.length ? `UpdateElementStyle(${[writeName(id), ...style].join(', ')})` : null
}

export const writeC4Diagram: DiagramWriter = (diagram: Diagram) => {
  const lines: string[] = []
  let depth = 1
  const push = (code: string) => lines.push(indent(depth) + code)
  const urls = new Map(diagram.items.flatMap((item) => (item.type === 'click' ? [[item.id, item.url]] : [])))

  for (const item of diagram.items) {
    if (item.type === 'group') {
      const group = diagram.groups.get(item.id)!
      push(`${writeElement(group, group.title, urls.get(item.id))} {`)
      depth++
    } else if (item.type === 'end') {
      depth = Math.max(1, depth - 1)
      push('}')
    } else if (item.type === 'node') {
      const node = diagram.nodes.get(item.id)
      if (node) push(writeElement(node, node.text, urls.get(item.id)))
    } else if (item.type === 'edge') push(writeRelation(item))
    else if (item.type === 'style') {
      const style = writeElementStyle(item)
      if (style) push(style)
    } else if (item.type === 'raw') push(item.text)
  }
  for (const edge of diagram.items) {
    if (edge.type !== 'edge' || !hasProps(edge.style)) continue
    const style = writeNamed(edge.style)
    if (style.length) push(`UpdateRelStyle(${[writeName(edge.from), writeName(edge.to), ...style].join(', ')})`)
  }
  const isEmpty = lines.every((line) => /^\s*(%%|accTitle|accDescr)/.test(line))
  if (isEmpty) push(NOTHING_YET)
  return lines
}
