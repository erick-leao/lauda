import type { DiagramNode } from '../../types/mermaid.types'
import { indent, singleLine, type DiagramWriter } from './writer'

function writeState({ id, text, shape }: DiagramNode) {
  if (/choice|fork|join/.test(shape)) return `state ${id} <<${shape}>>`
  return text === id ? id : `state "${singleLine(text.replace(/"/g, "'"))}" as ${id}`
}

export const writeStateDiagram: DiagramWriter = ({ items, nodes }) => {
  const lines: string[] = []
  const nameOf = (id: string) => (id.startsWith('[*]') ? '[*]' : id)
  let depth = 1
  for (const item of items) {
    if (item.type === 'raw' && item.text === '}') depth = Math.max(1, depth - 1)
    const push = (code: string) => lines.push(indent(depth) + code)
    if (item.type === 'raw') {
      push(item.text)
      if (/\{$/.test(item.text)) depth++
    } else if (item.type === 'node') {
      const node = nodes.get(item.id)
      if (node && !item.id.startsWith('[*]')) push(writeState(node))
    } else if (item.type === 'edge')
      push(`${nameOf(item.from)} --> ${nameOf(item.to)}${item.label ? ` : ${singleLine(item.label)}` : ''}`)
    else if (item.type === 'style') push(`style ${item.id} ${item.css}`)
  }
  return lines
}
