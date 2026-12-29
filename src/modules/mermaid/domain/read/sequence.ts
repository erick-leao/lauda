import type { DiagramNode } from '../../types/mermaid.types'
import { unescapeText } from '../text'
import { raw, touchNode, type DiagramReader } from './reader'

const PARTICIPANT = /^(participant|actor)\s+(.+?)(?:\s+as\s+(.+))?$/
const MESSAGE = /^(.+?)\s*(<<-->>|<<->>|-->>|->>|--x|-x|--\)|-\)|-->|->)\s*([+-]?)\s*([^:]+?)\s*:\s*(.*)$/u
const NOT_EDITED =
  /^(%%|Note\b|note\b|loop\b|alt\b|else\b|opt\b|par\b|and\b|critical\b|option\b|break\b|rect\b|end$|activate\b|deactivate\b|autonumber\b|title\b|box\b|create\b|destroy\b|links?\b)/

export const readSequenceDiagram: DiagramReader = (diagram, lines) => {
  const { items } = diagram
  const touch = (id: string, changes?: Partial<DiagramNode>) =>
    touchNode(diagram, { id, text: id, shape: 'participant' }, changes)

  for (const line of lines.map((l) => l.trim()).filter(Boolean)) {
    let match: RegExpMatchArray | null
    if ((match = line.match(PARTICIPANT))) {
      const [, shape, id, text = id] = match
      touch(id, { text: unescapeText(text), shape })
      items.push({ type: 'node', id })
    } else if (NOT_EDITED.test(line)) items.push(raw(line))
    else if ((match = line.match(MESSAGE))) {
      const [, from, operator, activation, to, label] = match
      touch(from)
      touch(to)
      items.push({ type: 'edge', from, operator, activation, to, label: unescapeText(label) })
    } else items.push(raw(line))
  }
}
