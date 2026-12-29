import { indent, type DiagramWriter } from './writer'

const CLOSES = /^(end|else|and|option)\b/
const OPENS = /^(loop|alt|else|opt|par|and|critical|option|break|rect|box)\b/

export const writeSequenceDiagram: DiagramWriter = ({ items, nodes }) => {
  const lines: string[] = []
  let depth = 1
  for (const item of items) {
    if (item.type === 'raw' && CLOSES.test(item.text)) depth = Math.max(1, depth - 1)
    const push = (code: string) => lines.push(indent(depth) + code)
    if (item.type === 'raw') {
      push(item.text)
      if (OPENS.test(item.text)) depth++
    } else if (item.type === 'node') {
      const node = nodes.get(item.id)
      if (!node) continue
      const alias = node.text === item.id ? '' : ` as ${node.text.replace(/\n/g, '<br/>')}`
      push(`${node.shape === 'actor' ? 'actor' : 'participant'} ${item.id}${alias}`)
    } else if (item.type === 'edge') {
      // ";" terminaria a mensagem
      const label = (item.label || ' ').replace(/;/g, ',').replace(/\n/g, '<br/>')
      push(`${item.from}${item.operator}${item.activation || ''}${item.to}: ${label}`)
    }
  }
  return lines
}
