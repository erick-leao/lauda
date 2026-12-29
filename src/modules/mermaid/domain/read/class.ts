import type { DiagramNode } from '../../types/mermaid.types'
import { raw, readStyle, touchNode, type DiagramReader } from './reader'

const NAME = '`[^`]+`|[\\p{L}\\p{N}_~-]+?'
const RELATION = '<\\|--|--\\|>|\\*--|--\\*|o--|--o|<--|-->|--|<\\|\\.\\.|\\.\\.\\|>|<\\.\\.|\\.\\.>|\\.\\.'

const CLASS = new RegExp(`^class\\s+(${NAME})(?:\\["([^"]*)"\\])?\\s*(\\{)?\\s*(\\})?$`, 'u')
const EDGE = new RegExp(
  `^(${NAME})\\s*(?:"([^"]*)"\\s*)?(${RELATION})\\s*(?:"([^"]*)"\\s*)?(${NAME})\\s*(?::\\s*(.*))?$`,
  'u',
)
const MEMBER = new RegExp(`^(${NAME})\\s*:\\s*(.+)$`, 'u')
const NOT_EDITED = /^(%%|direction\b|classDef\b|cssClass\b|note\b|namespace\b|<<|click\b|link\b|callback\b|[{}])/

export const readClassDiagram: DiagramReader = (diagram, lines) => {
  const { items } = diagram
  let open: DiagramNode | null = null
  const touch = (id: string) => touchNode(diagram, { id, text: id.replace(/`/g, ''), shape: 'class', members: [] })

  for (const line of lines.map((l) => l.trim()).filter(Boolean)) {
    if (open) {
      if (line === '}') open = null
      else open.members!.push(line)
      continue
    }
    const known = readStyle(line) ?? (NOT_EDITED.test(line) ? raw(line) : undefined)
    if (known) {
      items.push(known)
      continue
    }
    let match: RegExpMatchArray | null
    if ((match = line.match(CLASS))) {
      const node = touch(match[1])
      if (match[2]) Object.assign(node, { text: match[2], labelled: true })
      items.push({ type: 'node', id: match[1] })
      if (match[3] && !match[4]) open = node
    } else if ((match = line.match(EDGE))) {
      const [, from, fromCount = '', operator, toCount = '', to, label = ''] = match
      touch(from)
      touch(to)
      items.push({ type: 'edge', from, to, fromCount, operator, toCount, label })
    } else if ((match = line.match(MEMBER))) {
      const id = match[1]
      touch(id).members!.push(match[2])
      if (!items.some((item) => item.type === 'node' && item.id === id)) items.push({ type: 'node', id })
    } else items.push(raw(line))
  }
}
