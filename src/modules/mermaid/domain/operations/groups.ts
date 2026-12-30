import { t } from '@/config/i18n'
import type { Diagram, DiagramItem } from '../../types/mermaid.types'
import { removeEmptyGroups, usualBoundary } from './c4'
import { edgesOf, groupOfEachItem, insertItems, keepingEdgeColors, removeEdge } from './edges'
import { placeNewGroup } from './grid'
import { removeNode } from './nodes'

export function isInside(diagram: Diagram, id: string, group: string) {
  for (let above = diagram.parents.get(id); above; above = diagram.parents.get(above)) if (above === group) return true
  return false
}

/** o que está direto no grupo */
export const childrenOf = (diagram: Diagram, group: string) =>
  [...diagram.parents].filter(([, parent]) => parent === group).map(([id]) => id)

/** tira do código as linhas de um grupo, com tudo o que há dentro */
function cutGroup(diagram: Diagram, id: string) {
  const start = diagram.items.findIndex((item) => item.type === 'group' && item.id === id)
  const end = diagram.items.findIndex((item) => item.type === 'end' && item.id === id)
  return diagram.items.splice(start, end - start + 1)
}

/** leva um objeto ou um grupo para dentro de outro grupo, ou para fora de todos */
export function moveToGroup(diagram: Diagram, id: string, group?: string | null) {
  const { parents } = diagram
  if ((parents.get(id) || null) === (group || null) || id === group || (group && isInside(diagram, group, id))) return

  keepingEdgeColors(diagram, () => {
    const cut = diagram.groups.has(id) ? cutGroup(diagram, id) : null
    const moving = new Set([id, ...[...parents.keys()].filter((key) => isInside(diagram, key, id))])
    const canStay = (home: string) => home === group || (!!group && isInside(diagram, group, home))
    const homes = groupOfEachItem(diagram)

    // o objeto pertence ao grupo em que é citado: as ligações dele saem do grupo antigo
    const edgesOut: DiagramItem[] = []
    const remaining: DiagramItem[] = []
    diagram.items.forEach((item, i) => {
      const home = homes[i]
      // no C4, quem liga não decide o grupo: só a linha do objeto, que é uma só
      const mentionsMoving =
        item.type === 'edge'
          ? diagram.kind !== 'c4' && (moving.has(item.from) || moving.has(item.to))
          : item.type === 'node' && item.id === id
      const isDeclaration = diagram.kind === 'c4' && item.type === 'node' && mentionsMoving
      if (!isDeclaration && (!home || !mentionsMoving || canStay(home))) {
        remaining.push(item)
        return
      }
      if (item.type !== 'edge') return
      edgesOut.push(item)
      // quem ficou no grupo continua citado nele
      for (const other of [item.from, item.to])
        if (!moving.has(other) && parents.get(other) === home && diagram.nodes.has(other))
          remaining.push({ type: 'node', id: other })
    })
    diagram.items = remaining

    if (cut) insertItems(diagram, cut, group)
    else if (group || !edgesOut.length) insertItems(diagram, [{ type: 'node', id }], group)
    for (const edge of edgesOut) insertItems(diagram, [edge])
    if (group) parents.set(id, group)
    else parents.delete(id)
  })
  if (diagram.kind === 'c4') removeEmptyGroups(diagram)
}

/** cria um grupo em volta dos objetos e devolve o nome dele */
export function createGroup(diagram: Diagram, ids: string[], title?: string) {
  const { groups, parents } = diagram
  // quem já está num grupo escolhido vai junto com ele
  const chosen = ids.filter(
    (id) => !ids.some((other) => other !== id && groups.has(other) && isInside(diagram, id, other)),
  )
  let n = 1
  while (groups.has(t('grupo') + n) || diagram.nodes.has(t('grupo') + n)) n++
  const id = t('grupo') + n

  const homes = chosen.map((child) => parents.get(child) || null)
  const home = homes.length && homes.every((other) => other === homes[0]) ? homes[0] : null
  groups.set(id, { id, title: title || t('Grupo {0}', n) })
  if (diagram.kind === 'c4') groups.get(id)!.shape = usualBoundary(diagram)
  insertItems(
    diagram,
    [
      { type: 'group', id },
      { type: 'end', id },
    ],
    home,
  )
  if (home) parents.set(id, home)
  for (const child of chosen) moveToGroup(diagram, child, id)
  if (diagram.grid) placeNewGroup(diagram, id, chosen)
  return id
}

/** desfaz o grupo e deixa o conteúdo onde está */
export function ungroup(diagram: Diagram, id: string) {
  for (let i = edgesOf(diagram).length - 1; i >= 0; i--) {
    const { from, to } = edgesOf(diagram)[i]
    if (from === id || to === id) removeEdge(diagram, i)
  }
  const home = diagram.parents.get(id)
  for (const child of childrenOf(diagram, id)) {
    if (home) diagram.parents.set(child, home)
    else diagram.parents.delete(child)
    delete diagram.grid?.[child]
  }
  diagram.parents.delete(id)
  diagram.groups.delete(id)
  diagram.items = diagram.items.filter(
    (item) => !(['group', 'end', 'style', 'click'].includes(item.type) && 'id' in item && item.id === id),
  )
  delete diagram.grid?.[id]
  delete diagram.positions?.[id]
}

/** tira o grupo e tudo o que há dentro */
export function removeGroup(diagram: Diagram, id: string) {
  for (const child of childrenOf(diagram, id)) {
    if (diagram.groups.has(child)) removeGroup(diagram, child)
    else removeNode(diagram, child)
  }
  ungroup(diagram, id)
}

export function setGroupDirection(diagram: Diagram, id: string, direction?: string | null) {
  diagram.groups.get(id)!.direction = direction || undefined
}
