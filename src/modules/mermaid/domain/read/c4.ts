import type { Diagram, DiagramGroup, DiagramItem, EdgeItem, Props } from '../../types/mermaid.types'
import {
  ELEMENT_STYLE,
  isBoundary,
  isElement,
  isRelation,
  namedValues,
  NOT_EDITED,
  readStatement,
  RELATION_STYLE,
  slotsOf,
} from '../c4'
import { unescapeText } from '../text'
import { raw, type DiagramReader } from './reader'

/** um texto entre aspas pode ocupar mais de uma linha */
function joinOpenLines(lines: string[]) {
  const hasOpenQuote = (line: string) => !NOT_EDITED.test(line) && (line.match(/"/g) || []).length % 2 === 1
  const joined: string[] = []
  for (const line of lines.map((text) => text.trim())) {
    const last = joined.length - 1
    if (last >= 0 && hasOpenQuote(joined[last])) joined[last] += ' ' + line
    else joined.push(line)
  }
  return joined.filter(Boolean)
}

/** separa o que o editor mostra do que só é guardado */
function take(values: Props) {
  const { label = '', techn, type, descr, link, alias, from, to, ...props } = values
  return {
    id: alias,
    from,
    to,
    text: unescapeText(label),
    technology: unescapeText(techn ?? type ?? ''),
    description: unescapeText(descr ?? ''),
    url: link,
    props,
  }
}

/** $bgColor, $borderColor e $fontColor são o que os outros tipos escrevem em "style" */
function readElementStyle(values: Props): DiagramItem {
  const { alias, bgColor, borderColor, fontColor, ...props } = values
  const css = [
    ['fill', bgColor],
    ['stroke', borderColor],
    ['color', fontColor],
  ]
    .filter(([, value]) => value)
    .map((pair) => pair.join(':'))
  return { type: 'style', id: alias, css: css.join(','), props }
}

/** no Mermaid, a mudança vale para a primeira ligação entre os dois; as repetidas viram uma só */
function styleRelation(diagram: Diagram, { from, to, ...style }: Props) {
  const edge = diagram.items.findLast(
    (item): item is EdgeItem => item.type === 'edge' && item.from === from && item.to === to,
  )
  if (edge) edge.style = { ...edge.style, ...style }
  return !!edge
}

export const readC4Diagram: DiagramReader = (diagram, lines) => {
  const { items, nodes, groups, parents, members } = diagram
  const open: string[] = []
  let isInDescription = false

  const place = (id: string) => {
    const group = open.at(-1)
    if (group) parents.set(id, group)
    else parents.delete(id)
  }

  const addLink = (id: string, url?: string) => {
    if (url) items.push({ type: 'click', id, url, tip: '' })
  }

  const openBoundary = (keyword: string, values: Props) => {
    const { id, text, technology, description, url, props } = take(values)
    const group: DiagramGroup = { id, title: text, shape: keyword, technology, description, props }
    groups.set(id, group)
    items.push({ type: 'group', id })
    addLink(id, url)
    place(id)
    open.push(id)
  }

  const addElement = (keyword: string, values: Props) => {
    const { id, text, technology, description, url, props } = take(values)
    // repetido, o objeto é o mesmo: vale o que foi escrito por último
    for (let i = items.length - 1; i >= 0 && nodes.has(id); i--) {
      const item = items[i]
      if ((item.type === 'node' || item.type === 'click') && item.id === id) items.splice(i, 1)
    }
    nodes.set(id, { id, text, shape: keyword, declared: true, technology, description, props })
    items.push({ type: 'node', id })
    addLink(id, url)
    place(id)
  }

  const addRelation = (operator: string, values: Props) => {
    const { from, to, text: label, technology, description, url, props } = take(values)
    const { order, ...others } = props
    if (url) others.link = url
    items.push({ type: 'edge', from, to, label, operator, technology, description, order, props: others })
  }

  /** lê uma instrução e devolve o resto da linha; null se o editor não a entende */
  const readNext = (text: string) => {
    if (text[0] === '{') return text.slice(1)
    if (text[0] === '}') {
      const id = open.pop()
      if (id) items.push({ type: 'end', id })
      return text.slice(1)
    }
    const statement = readStatement(text)
    if (!statement) return null
    const { keyword, args, rest } = statement
    const slots =
      keyword === 'UpdateElementStyle' ? ELEMENT_STYLE : keyword === 'UpdateRelStyle' ? RELATION_STYLE : null
    const values = namedValues(args, slots ?? slotsOf(keyword))
    if (isBoundary(keyword) && values.alias) openBoundary(keyword, values)
    else if (isElement(keyword) && values.alias) addElement(keyword, values)
    // sem o texto, nem que seja vazio, o Mermaid não desenha a ligação
    else if (isRelation(keyword) && values.from && values.to && values.label != null) addRelation(keyword, values)
    else if (slots === ELEMENT_STYLE && values.alias) items.push(readElementStyle(values))
    else if (slots !== RELATION_STYLE || !styleRelation(diagram, values))
      items.push(raw(rest ? text.slice(0, -rest.length).trim() : text))
    return rest
  }

  for (const line of joinOpenLines(lines)) {
    if (isInDescription || NOT_EDITED.test(line)) {
      items.push(raw(line))
      isInDescription = (isInDescription || /^accDescr\s*\{/.test(line)) && !line.includes('}')
      continue
    }
    for (let text = line; text;) {
      const rest = readNext(text)
      if (rest === null) items.push(raw(text))
      text = rest?.trim() ?? ''
    }
  }
  while (open.length) items.push({ type: 'end', id: open.pop()! })

  groups.forEach((_, id) => members.set(id, new Set()))
  nodes.forEach((_, id) => {
    for (let group = parents.get(id); group; group = parents.get(group)) members.get(group)?.add(id)
  })
}
