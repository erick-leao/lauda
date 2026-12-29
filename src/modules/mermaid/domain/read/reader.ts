import type { Diagram, DiagramItem, DiagramNode } from '../../types/mermaid.types'

/** lê as linhas do diagrama, sem a primeira, para dentro do modelo */
export type DiagramReader = (diagram: Diagram, lines: string[]) => void

/** devolve o objeto do modelo, criado na primeira vez que aparece, com o que for passado */
export function touchNode(diagram: Diagram, base: DiagramNode, changes: Partial<DiagramNode> = {}) {
  const node = diagram.nodes.get(base.id) ?? base
  Object.assign(node, changes)
  diagram.nodes.set(base.id, node)
  return node
}

export function readStyle(line: string): DiagramItem | undefined {
  const match = line.match(/^style\s+(\S+)\s+(.+)$/)
  return match ? { type: 'style', id: match[1], css: match[2] } : undefined
}

export const raw = (text: string): DiagramItem => ({ type: 'raw', text })
