import type { DiagramNode } from '../../types/mermaid.types'
import { unquote } from '../text'
import { raw, readStyle, touchNode, type DiagramReader } from './reader'

const NAME = '"[^"]+"|[\\p{L}\\p{N}_-]+'
const ENTITY = new RegExp(`^(${NAME})\\s*(?:\\[\\s*"?([^\\]"]+)"?\\s*\\])?\\s*(\\{)?\\s*(\\})?$`, 'u')
const EDGE = new RegExp(`^(${NAME})\\s*([|}][|o](?:--|\\.\\.)[|o][|{])\\s*(${NAME})\\s*(?::\\s*(.*))?$`, 'u')
const NOT_EDITED = /^(%%|direction\b|classDef\b|class\s)/

export const readEntityDiagram: DiagramReader = (diagram, lines) => {
  const { items } = diagram
  let open: DiagramNode | null = null
  const touch = (id: string) => touchNode(diagram, { id, text: id, shape: 'entity', members: [] })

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
    if ((match = line.match(EDGE))) {
      const from = unquote(match[1])
      const to = unquote(match[3])
      touch(from)
      touch(to)
      items.push({ type: 'edge', from, to, operator: match[2], label: unquote(match[4] || '') })
    } else if ((match = line.match(ENTITY))) {
      const node = touch(unquote(match[1]))
      if (match[2]) Object.assign(node, { text: match[2], labelled: true })
      items.push({ type: 'node', id: node.id })
      if (match[3] && !match[4]) open = node
    } else items.push(raw(line))
  }
}
