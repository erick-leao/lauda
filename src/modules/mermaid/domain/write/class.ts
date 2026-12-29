import type { DiagramNode, EdgeItem } from '../../types/mermaid.types'
import { indent, singleLine, type DiagramWriter } from './writer'

/** um bloco com nome e linhas dentro, usado por classes e entidades */
export function writeBlock(head: string, node: DiagramNode) {
  if (!node.members?.length) return [indent(1) + head]
  return [`${indent(1)}${head} {`, ...node.members.map((member) => indent(2) + member), `${indent(1)}}`]
}

function writeRelation({ from, to, fromCount, toCount, operator, label }: EdgeItem) {
  const count = (text?: string) => (text ? ` "${text}"` : '')
  return `${from}${count(fromCount)} ${operator}${count(toCount)} ${to}${label ? ` : ${singleLine(label)}` : ''}`
}

export const writeClassDiagram: DiagramWriter = ({ items, nodes }) => {
  const lines: string[] = []
  const written = new Set<string>()
  for (const item of items) {
    if (item.type === 'raw') lines.push(indent(1) + item.text)
    else if (item.type === 'node') {
      const node = nodes.get(item.id)
      if (!node || written.has(item.id)) continue
      written.add(item.id)
      lines.push(...writeBlock(`class ${item.id}${node.labelled ? `["${node.text.replace(/"/g, "'")}"]` : ''}`, node))
    } else if (item.type === 'edge') lines.push(indent(1) + writeRelation(item))
    else if (item.type === 'style') lines.push(`${indent(1)}style ${item.id} ${item.css}`)
  }
  return lines
}
