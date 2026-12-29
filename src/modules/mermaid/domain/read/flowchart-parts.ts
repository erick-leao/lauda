// Os pedaços de uma linha do fluxograma: o objeto, como A[texto], e a ligação, como -->|texto|.
import type { Diagram, DiagramNode, EdgeItem } from '../../types/mermaid.types'
import { BRACKET_ORDER, BRACKETS, shapeByKeyword } from '../shapes'
import { hasProps, IDENTIFIER, PROPS, readProps, unescapeText } from '../text'

const NODE_ID = new RegExp(`^\\s*(${IDENTIFIER})`, 'u')
const NODE_PROPS = new RegExp(`^\\s*${PROPS}`)

function readBrackets(text: string) {
  for (const shape of BRACKET_ORDER) {
    const [open, close] = BRACKETS[shape]
    if (!text.startsWith(open)) continue
    const body = text.slice(open.length)
    let end: number
    let label: string
    if (body[0] === '"') {
      const quoteEnd = body.indexOf('"', 1)
      if (quoteEnd < 0 || !body.slice(quoteEnd + 1).startsWith(close)) continue
      label = body.slice(1, quoteEnd)
      end = quoteEnd + 1
    } else {
      end = body.indexOf(close)
      if (end < 0 || /["[\](){}]/.test(body.slice(0, end))) continue
      label = body.slice(0, end)
    }
    return { shape, label: unescapeText(label.trim()), rest: body.slice(end + close.length) }
  }
  return null
}

/** lê um objeto no começo do texto e devolve o que sobra depois dele */
export function readNode(text: string, diagram: Diagram): { id: string; rest: string } | null {
  const start = text.match(NODE_ID)
  if (!start || start[1] === 'end') return null
  const id = start[1]
  let rest = text.slice(start[0].length)
  const brackets = readBrackets(rest)
  if (brackets) rest = brackets.rest

  let className: string | undefined
  const readClass = () => {
    const match = rest.match(/^:::([\w-]+)/)
    if (!match) return
    className = match[1]
    rest = rest.slice(match[0].length)
  }
  readClass()
  const propsMatch = rest.match(NODE_PROPS)
  const props = propsMatch && readProps(propsMatch[1])
  if (propsMatch) {
    rest = rest.slice(propsMatch[0].length)
    readClass()
  }
  if (!brackets && /^[[({>@]/.test(rest)) return null
  if (props?.shape && !shapeByKeyword(props.shape)) return null

  const node: DiagramNode = diagram.nodes.get(id) ?? { id, text: id, shape: 'rect' }
  if (brackets) Object.assign(node, { shape: brackets.shape, text: brackets.label, declared: true })
  if (props) {
    const { shape, label, ...others } = props
    const long = { longForm: true, declared: true }
    if (shape) Object.assign(node, long, { shape: shapeByKeyword(shape) })
    if (others.img || others.icon) Object.assign(node, long, { shape: others.img ? 'img' : 'icon' })
    if (label != null) Object.assign(node, long, { text: unescapeText(label) })
    if (hasProps(others)) node.props = { ...node.props, ...others }
  }
  if (className) node.className = className
  diagram.nodes.set(id, node)
  return { id, rest }
}

type Link = Pick<EdgeItem, 'edgeId' | 'line' | 'length' | 'start' | 'end' | 'label'> & { rest: string }

function lineOf(mark: string): EdgeItem['line'] {
  if (mark[0] === '=') return 'thick'
  if (mark[0] === '~') return 'hidden'
  return mark[1] === '.' ? 'dotted' : 'solid'
}

/** quantos passos a ligação ocupa: cada traço a mais no código é um passo */
function lengthOf(mark: string, hasEnd: string) {
  if (mark[0] === '~') return Math.max(1, mark.length - 2)
  return Math.max(1, mark.includes('.') ? mark.replace(/-/g, '').length : mark.length - (hasEnd ? 1 : 2))
}

/** lê uma ligação no começo do texto e devolve o que sobra depois dela */
export function readLink(text: string): Link | null {
  let edgeId: string | undefined
  const name = text.match(/^\s*([\w-]+)@(?=[<xo]?(?:--|==|-\.|~~~))/)
  if (name) {
    edgeId = name[1]
    text = text.slice(name[0].length)
  }
  // -->|texto|
  let match = text.match(/^\s*([<xo]?)(--+|==+|-\.+-|~~~+)([>xo]?)\s*(?:\|([^|]*)\|)?/)
  if (match && (match[3] || match[2].length > 2)) {
    const [all, start, mark, end, label = ''] = match
    return {
      edgeId,
      start,
      line: lineOf(mark),
      length: lengthOf(mark, end),
      end,
      label: unescapeText(label.trim().replace(/^"|"$/g, '')),
      rest: text.slice(all.length),
    }
  }
  // -- texto -->
  match = text.match(
    /^\s*([<xo]?)(--|==|-\.)\s*(?:"([^"]*)"|([^|"\n]+?))\s*(--+|==+|\.+-)([>xo]?)(?=\s|$|[\p{L}\p{N}_])/u,
  )
  if (!match) return null
  const [all, start, opening, quoted, plain, closing, end] = match
  return {
    edgeId,
    start,
    line: lineOf(opening),
    length: lengthOf(closing, end),
    end,
    label: unescapeText((quoted ?? plain).trim()),
    rest: text.slice(all.length),
  }
}
