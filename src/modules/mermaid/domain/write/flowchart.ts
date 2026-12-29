import type { ClickItem, Diagram, DiagramNode, EdgeItem, Props } from '../../types/mermaid.types'
import { BRACKETS, FLOW_SHAPES } from '../shapes'
import { hasProps, quote, quoteIfNeeded, writeProps } from '../text'
import { indent, type DiagramWriter } from './writer'

/** a ligação sem os objetos, como -->|texto| */
function writeLink(edge: EdgeItem) {
  const extra = (mark: string) => mark.repeat((edge.length || 1) - 1)
  const { start = '', end = '' } = edge
  let link: string
  if (edge.line === 'hidden') link = '~~~' + extra('~')
  else if (edge.line === 'dotted') link = `${start}-.${extra('.')}-${end}`
  else if (edge.line === 'thick') link = `${start}==${extra('=')}${end || '='}`
  else link = `${start}--${extra('-')}${end || '-'}`
  const label = edge.label ? `|${quoteIfNeeded(edge.label)}|` : ''
  return (edge.edgeId ? edge.edgeId + '@' : '') + link + label
}

function writeClick({ id, url, tip, target, call }: ClickItem) {
  const action = url ? `href ${quote(url)}` : call || 'callback'
  return `click ${id} ${action}${tip ? ' ' + quote(tip) : ''}${url && target ? ' ' + target : ''}`
}

/** o objeto na primeira vez que aparece; a forma longa não cabe no meio de uma ligação */
function writeNode(node: DiagramNode): { code: string; isLong: boolean } {
  const { id, text, shape, declared, longForm } = node
  const className = node.className ? ':::' + node.className : ''
  const brackets = !longForm && BRACKETS[shape]
  if (brackets) {
    const isBare = shape === 'rect' && text === id && !declared
    const body = isBare ? '' : brackets[0] + quoteIfNeeded(text) + brackets[1]
    return { code: id + body + className + (hasProps(node.props) ? writeProps(node.props) : ''), isLong: false }
  }
  const props: Props = {}
  if (FLOW_SHAPES[shape]) props.shape = FLOW_SHAPES[shape].keyword
  if (text && text !== id) props.label = text
  return { code: id + className + writeProps({ ...props, ...node.props }), isLong: true }
}

export const writeFlowchart: DiagramWriter = (diagram: Diagram) => {
  const lines: string[] = []
  const written = new Set<string>()
  /** o que já foi citado em cada grupo aberto */
  const mentions: Set<string>[] = [new Set()]
  let depth = 1

  const push = (code: string) => lines.push(indent(depth) + code)
  const mention = (id: string) => mentions.at(-1)!.add(id)
  const define = (id: string) => {
    const node = diagram.nodes.get(id)
    if (!node || written.has(id)) return null
    written.add(id)
    return writeNode(node)
  }

  /** as propriedades das ligações só valem fora dos grupos */
  const edgeProps: string[] = []

  const writeEdge = (edge: EdgeItem) => {
    const longNodes: string[] = []
    const endpoint = (id: string) => {
      mention(id)
      const node = define(id)
      if (!node) return id
      if (!node.isLong) return node.code
      longNodes.push(node.code)
      return id
    }
    const from = endpoint(edge.from)
    push(`${from} ${writeLink(edge)} ${endpoint(edge.to)}`)
    longNodes.forEach(push)
    if (edge.edgeId && hasProps(edge.props)) edgeProps.push(edge.edgeId + writeProps(edge.props))
  }

  for (const item of diagram.items) {
    switch (item.type) {
      case 'end': {
        depth = Math.max(1, depth - 1)
        mentions.pop()
        if (!mentions.length) mentions.push(new Set())
        push('end')
        const group = diagram.groups.get(item.id)
        if (group && hasProps(group.props)) push(group.id + writeProps(group.props))
        mention(item.id)
        break
      }
      case 'group': {
        const { id, title, direction } = diagram.groups.get(item.id)!
        push(`subgraph ${id}${title === id ? '' : ` [${quoteIfNeeded(title)}]`}`)
        depth++
        mentions.push(new Set())
        if (direction) push(`direction ${direction}`)
        break
      }
      case 'node': {
        const isNewHere = depth > 1 && !mentions.at(-1)!.has(item.id)
        if (written.has(item.id) && !isNewHere) break
        const node = define(item.id)
        mention(item.id)
        push(node ? node.code : item.id)
        break
      }
      case 'edge':
        writeEdge(item)
        break
      case 'style':
        push(`style ${item.id} ${item.css}`)
        break
      case 'click':
        push(writeClick(item))
        break
      case 'raw':
        push(item.text)
    }
    if (depth === 1) edgeProps.splice(0).forEach(push)
  }
  return lines
}
