import { t } from '@/config/i18n'
import type { DiagramGroup, DiagramItem, EdgeItem } from '../../types/mermaid.types'
import { IDENTIFIER, PROPS, readProps, unescapeText, unquote } from '../text'
import { readLink, readNode } from './flowchart-parts'
import { raw, readStyle, type DiagramReader } from './reader'

const ONLY_ID = new RegExp(`^${IDENTIFIER}$`, 'u')
const PROPS_LINE = new RegExp(`^(${IDENTIFIER})${PROPS}$`, 'u')
const NOT_EDITED = /^(%%|direction\b|classDef\b|class\s|click\b|linkStyle\b|accTitle|accDescr)/

/** junta as linhas de um texto entre aspas ou de um @{ … } que ocupa mais de uma linha */
function joinOpenLines(lines: string[]) {
  const hasOpenQuote = (line: string) => !/^\s*%%/.test(line) && (line.match(/"/g) || []).length % 2 === 1
  const hasOpenProps = (line: string) => /@\{[^}]*$/.test(line.replace(/"[^"]*"/g, ''))
  const joined: string[] = []
  for (const line of lines) {
    const last = joined.length - 1
    if (last >= 0 && hasOpenQuote(joined[last])) joined[last] += '<br/>' + line.trim()
    else if (last >= 0 && hasOpenProps(joined[last])) joined[last] += ', ' + line.trim()
    else joined.push(line)
  }
  return joined
}

/** as instruções de uma linha, que podem vir separadas por ";" */
const statementsOf = (line: string) =>
  (line.match(/(?:"[^"]*"|#\w+;|[^;"]|")+/g) || []).map((part) => part.trim()).filter(Boolean)

function readClick(statement: string): DiagramItem | undefined {
  const link = statement.match(/^click\s+(\S+)\s+(?:href\s+)?"([^"]*)"(?:\s+"([^"]*)")?(?:\s+(_\w+))?$/)
  if (link) return { type: 'click', id: link[1], url: link[2], tip: unescapeText(link[3] || ''), target: link[4] || '' }
  const call = statement.match(/^click\s+(\S+)\s+((?:call\s+)?[\w$.]+(?:\([^)]*\))?)(?:\s+"([^"]*)")?$/)
  return call ? { type: 'click', id: call[1], call: call[2], tip: unescapeText(call[3] || '') } : undefined
}

export const readFlowchart: DiagramReader = (diagram, lines) => {
  const { items, groups, parents, members } = diagram
  /** os grupos abertos, e o que foi citado dentro de cada um */
  const open: { id: string; mentions: Set<string> }[] = []
  const edgesById = new Map<string, EdgeItem>()

  const mention = (id: string) => open.at(-1)?.mentions.add(id)

  const closeGroup = () => {
    const { id, mentions } = open.pop()!
    for (const inside of mentions) if (inside !== id && !parents.has(inside)) parents.set(inside, id)
    mention(id)
    items.push({ type: 'end', id })
  }

  const unusedGroupId = () => {
    let n = 1
    while (groups.has(t('grupo') + n) || diagram.nodes.has(t('grupo') + n)) n++
    return t('grupo') + n
  }

  const openGroup = (statement: string) => {
    const text = statement.slice(8).trim()
    const named = text.match(/^([^\s["]+)\s*\[\s*(.*?)\s*\]$/)
    const title = unescapeText(unquote(named ? named[2] : text))
    const id = (named ? named[1] : ONLY_ID.test(title) && title) || unusedGroupId()
    groups.set(id, { id, title })
    open.push({ id, mentions: new Set() })
    items.push({ type: 'group', id })
  }

  /** objetos ligados por "&" */
  const readNodes = (text: string) => {
    const ids: string[] = []
    for (let rest = text; ;) {
      const node = readNode(rest, diagram)
      if (!node) return null
      ids.push(node.id)
      const and = node.rest.match(/^\s*&\s*/)
      if (!and) return { ids, rest: node.rest }
      rest = node.rest.slice(and[0].length)
    }
  }

  /** uma corrente de objetos e ligações; null se tiver algo que o editor não entende */
  const readChain = (statement: string) => {
    const added: DiagramItem[] = []
    let from = readNodes(statement)
    if (!from) return null
    if (!from.rest.trim()) return from.ids.map((id): DiagramItem => ({ type: 'node', id }))
    while (from.rest.trim()) {
      const link = readLink(from.rest)
      const to = link && readNodes(link.rest)
      if (!to) return null
      const { rest: _, edgeId, ...style } = link
      const lastFrom = from.ids.length - 1
      from.ids.forEach((a, i) =>
        to.ids.forEach((b, j) => {
          const edge: EdgeItem = { type: 'edge', from: a, to: b, ...style }
          if (edgeId && i === lastFrom && !j) edge.edgeId = edgeId
          added.push(edge)
        }),
      )
      from = to
    }
    return added
  }

  /** nome@{ … } de uma ligação ou de um grupo que já apareceu */
  const readPropsLine = (statement: string) => {
    const match = statement.match(PROPS_LINE)
    const target: EdgeItem | DiagramGroup | undefined = match
      ? (edgesById.get(match[1]) ?? groups.get(match[1]))
      : undefined
    if (!match || !target) return false
    target.props = { ...target.props, ...readProps(match[2]) }
    if (!edgesById.has(match[1])) mention(match[1])
    return true
  }

  for (const statement of joinOpenLines(lines).flatMap(statementsOf)) {
    if (/^subgraph\b/.test(statement)) {
      openGroup(statement)
      continue
    }
    if (statement === 'end') {
      if (open.length) closeGroup()
      else items.push(raw(statement))
      continue
    }
    const direction = open.length && statement.match(/^direction\s+(TB|TD|BT|LR|RL)$/)
    if (direction) {
      groups.get(open.at(-1)!.id)!.direction = direction[1] === 'TD' ? 'TB' : direction[1]
      continue
    }
    const known = readStyle(statement) ?? readClick(statement)
    if (known || NOT_EDITED.test(statement)) {
      items.push(known ?? raw(statement))
      continue
    }
    if (readPropsLine(statement)) continue

    const nodesBefore = new Map([...diagram.nodes].map(([id, node]) => [id, { ...node }]))
    const added = readChain(statement)
    if (!added) {
      diagram.nodes = nodesBefore
      items.push(raw(statement))
      continue
    }
    for (const item of added) {
      if (item.type === 'edge') {
        if (item.edgeId) edgesById.set(item.edgeId, item)
        mention(item.from)
        mention(item.to)
      } else if (item.type === 'node') mention(item.id)
    }
    items.push(...added)
  }
  while (open.length) closeGroup()

  // uma ligação pode citar um grupo pelo nome: ele não é um objeto
  groups.forEach((_, id) => {
    diagram.nodes.delete(id)
    members.set(id, new Set())
  })
  diagram.items = items.filter((item) => !(item.type === 'node' && groups.has(item.id)))
  diagram.nodes.forEach((_, id) => {
    for (let group = parents.get(id); group; group = parents.get(group)) members.get(group)!.add(id)
  })
}
