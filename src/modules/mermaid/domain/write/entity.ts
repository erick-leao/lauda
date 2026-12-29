import { writeBlock } from './class'
import { indent, type DiagramWriter } from './writer'

const quoteName = (name: string) => (/^[\p{L}\p{N}_-]+$/u.test(name) ? name : `"${name}"`)
const quoteLabel = (label: string) => (/^[\p{L}\p{N}_]+$/u.test(label) ? label : `"${label.replace(/["\n]/g, ' ')}"`)

export const writeEntityDiagram: DiagramWriter = ({ items, nodes }) => {
  const lines: string[] = []
  const written = new Set<string>()
  for (const item of items) {
    if (item.type === 'raw') lines.push(indent(1) + item.text)
    else if (item.type === 'node') {
      const node = nodes.get(item.id)
      if (!node || written.has(item.id)) continue
      written.add(item.id)
      const label = node.labelled ? `["${node.text.replace(/["\]]/g, "'")}"]` : ''
      lines.push(...writeBlock(quoteName(item.id) + label, node))
    } else if (item.type === 'edge')
      lines.push(
        `${indent(1)}${quoteName(item.from)} ${item.operator} ${quoteName(item.to)} : ${quoteLabel(item.label)}`,
      )
    else if (item.type === 'style') lines.push(`${indent(1)}style ${item.id} ${item.css}`)
  }
  return lines
}
