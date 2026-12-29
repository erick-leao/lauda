import type { DiagramNode } from '../../types/mermaid.types'
import { IDEA_SHAPES } from '../read/mindmap'
import { indent, type DiagramWriter } from './writer'

function writeIdea(node: DiagramNode) {
  const needsQuotes = /[()[\]{}"\n]/.test(node.text) || !node.text.trim()
  const shape = node.shape === 'none' && needsQuotes ? 'rect' : node.shape
  const text = node.text.replace(/\n/g, '<br/>').replace(/"/g, "'")
  if (shape === 'none') return text
  const [, open, close] = IDEA_SHAPES.find(([name]) => name === shape)!
  return node.prefix + open + (needsQuotes ? `"${text.trim() || ' '}"` : text) + close
}

export const writeMindmap: DiagramWriter = ({ items, nodes }) =>
  items.flatMap((item) => {
    if (item.type !== 'node') return []
    const node = nodes.get(item.id)!
    return [writeIdea(node), ...(item.extras || [])].map((text) => indent(node.level! + 1) + text)
  })
