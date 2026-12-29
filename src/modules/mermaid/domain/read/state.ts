import { raw, readStyle, touchNode, type DiagramReader } from './reader'
import type { DiagramNode } from '../../types/mermaid.types'

const EDGE = /^(\[\*\]|[^\s:{}-][^\s:{}]*?)\s*-->\s*(\[\*\]|[^\s:{}]+)\s*(?::\s*(.*))?$/
const NOT_EDITED = /^(%%|direction\b|classDef\b|class\s|state\b|[{}]|--$|hide\b|scale\b)/

export const START_ID = '[*]s'
export const END_ID = '[*]e'

export const readStateDiagram: DiagramReader = (diagram, lines) => {
  const { items } = diagram
  let inNote = false
  const touch = (id: string, changes?: Partial<DiagramNode>) =>
    touchNode(diagram, { id, text: id, shape: 'state' }, changes)

  /** [*] é o começo de um lado da seta e o fim do outro */
  const pointOf = (name: string, isTarget: boolean) => {
    if (name !== '[*]') return touch(name).id
    return touch(isTarget ? END_ID : START_ID, { text: '', shape: isTarget ? 'end' : 'start' }).id
  }

  for (const line of lines.map((l) => l.trim()).filter(Boolean)) {
    if (inNote) {
      items.push(raw(line))
      if (/^end note$/.test(line)) inNote = false
      continue
    }
    if (/^note\b/.test(line)) {
      inNote = !/:/.test(line)
      items.push(raw(line))
      continue
    }
    const style = readStyle(line)
    if (style) {
      items.push(style)
      continue
    }
    let match: RegExpMatchArray | null
    if ((match = line.match(/^state\s+"([^"]*)"\s+as\s+([^\s{]+)$/))) {
      touch(match[2], { text: match[1] })
      items.push({ type: 'node', id: match[2] })
    } else if ((match = line.match(/^state\s+(\S+)\s+<<(choice|fork|join)>>$/))) {
      touch(match[1], { shape: match[2], text: '' })
      items.push({ type: 'node', id: match[1] })
    } else if ((match = line.match(EDGE))) {
      const from = pointOf(match[1], false)
      items.push({ type: 'edge', from, to: pointOf(match[2], true), label: match[3] || '' })
    } else if (NOT_EDITED.test(line)) items.push(raw(line))
    else if ((match = line.match(/^([^\s:]+)\s*:\s*(.+)$/))) {
      touch(match[1], { text: match[2] })
      items.push({ type: 'node', id: match[1] })
    } else if (/^[^\s:{}"]+$/.test(line)) {
      touch(line)
      items.push({ type: 'node', id: line })
    } else items.push(raw(line))
  }
}
