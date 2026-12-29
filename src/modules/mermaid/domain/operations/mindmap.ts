// O mapa mental é uma lista de ideias: o nível de cada uma diz dentro de qual ela está.
import { t } from '@/config/i18n'
import type { Diagram, DiagramNode, NodeItem } from '../../types/mermaid.types'

const ideasOf = (diagram: Diagram) => diagram.items as NodeItem[]
const levelOf = (diagram: Diagram, id: string) => diagram.nodes.get(id)!.level!
const indexOf = (diagram: Diagram, id?: string) => ideasOf(diagram).findIndex((item) => item.id === id)

/** a linha depois da ideia e de tudo o que está dentro dela */
function endOfBranch(diagram: Diagram, index: number, level: number) {
  const ideas = ideasOf(diagram)
  let end = index + 1
  while (end < ideas.length && levelOf(diagram, ideas[end].id) > level) end++
  return end
}

/** o Mermaid numera as ideias pela ordem: depois de mudar a ordem, os nomes mudam. Devolve o novo de cada antigo. */
function renumber(diagram: Diagram): Record<string, string> {
  const newIds: Record<string, string> = {}
  const nodes = new Map<string, DiagramNode>()
  ideasOf(diagram).forEach((item, i) => {
    const id = `node_${i}`
    newIds[item.id] = id
    nodes.set(id, { ...diagram.nodes.get(item.id)!, id })
    item.id = id
  })
  diagram.nodes = nodes
  return newIds
}

export function addIdea(diagram: Diagram, shape = 'none', text = t('Nova ideia'), parentId?: string) {
  const parent = (parentId && diagram.nodes.get(parentId)) || diagram.nodes.get(ideasOf(diagram)[0]?.id)
  const level = parent ? parent.level! + 1 : 0
  const at = parent ? endOfBranch(diagram, indexOf(diagram, parent.id), parent.level!) : 0
  const id = `new${diagram.items.length}`
  diagram.nodes.set(id, { id, text, shape, level, prefix: '' })
  diagram.items.splice(at, 0, { type: 'node', id })
  return renumber(diagram)[id]
}

/** leva a ideia, com tudo o que está nela, para dentro de outra */
export function moveIdea(diagram: Diagram, id: string, parentId: string) {
  const from = indexOf(diagram, id)
  const parent = diagram.nodes.get(parentId)
  if (from <= 0 || !parent) return id
  const level = levelOf(diagram, id)
  const end = endOfBranch(diagram, from, level)
  const branch = ideasOf(diagram).slice(from, end)
  if (branch.some((item) => item.id === parentId)) return id
  diagram.items.splice(from, end - from)
  for (const item of branch) diagram.nodes.get(item.id)!.level! += parent.level! + 1 - level
  diagram.items.splice(endOfBranch(diagram, indexOf(diagram, parentId), parent.level!), 0, ...branch)
  return renumber(diagram)[id]
}

/** tira a ideia e tudo o que está nela; a do centro fica */
export function removeIdea(diagram: Diagram, id: string) {
  const at = indexOf(diagram, id)
  if (at > 0) diagram.items.splice(at, endOfBranch(diagram, at, levelOf(diagram, id)) - at)
  renumber(diagram)
}
