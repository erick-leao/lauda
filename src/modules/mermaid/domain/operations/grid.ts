// A grade: linhas e colunas que o próprio Mermaid entende. Cada grupo tem a sua.
import type { Diagram, GridCell, Point } from '../../types/mermaid.types'

/** o lugar e o tamanho de um objeto no desenho; x e y são o centro */
export interface Box extends Point {
  width: number
  height: number
  isGroup?: boolean
}

const AXES = ['row', 'column'] as const

/** tira as linhas e colunas vazias */
function pack(diagram: Diagram, ids: string[]) {
  const grid = diagram.grid!
  for (const axis of AXES) {
    const used = [...new Set(ids.map((id) => grid[id][axis]))].sort((a, b) => a - b)
    for (const id of ids) grid[id][axis] = used.indexOf(grid[id][axis]) + 1
  }
}

/** guarda o grupo novo na casa do primeiro objeto e arruma os de dentro */
export function placeNewGroup(diagram: Diagram, group: string, ids: string[]) {
  const grid = diagram.grid!
  const placed = ids.filter((id) => grid[id])
  if (!placed.length) return
  grid[group] = {
    row: Math.min(...placed.map((id) => grid[id].row)),
    column: Math.min(...placed.map((id) => grid[id].column)),
  }
  pack(diagram, placed)
}

/** os objetos e grupos que dividem a mesma grade */
export function gridSiblings(diagram: Diagram, id: string) {
  const home = diagram.parents.get(id) || null
  return [...diagram.nodes.keys(), ...diagram.groups.keys()].filter(
    (other) => other !== id && (diagram.parents.get(other) || null) === home && diagram.grid![other],
  )
}

/** põe o objeto na linha e na coluna; meio passo abre uma linha ou coluna nova */
export function moveToCell(diagram: Diagram, id: string, target: GridCell) {
  const grid = diagram.grid!
  const siblings = gridSiblings(diagram, id)
  const previous = grid[id]
  const cell = { ...target }
  for (const axis of AXES) {
    if (!(cell[axis] % 1)) continue
    cell[axis] = Math.ceil(cell[axis])
    for (const other of siblings) if (grid[other][axis] >= cell[axis]) grid[other][axis]++
  }
  // na casa de outro, os dois trocam de lugar
  const occupant = siblings.find((other) => grid[other].row === cell.row && grid[other].column === cell.column)
  if (occupant && previous) grid[occupant] = { ...previous }
  grid[id] = cell
  if (previous || siblings.length) pack(diagram, [...siblings, id])
}

/** lê o desenho atual e transforma em linhas e colunas, grupo por grupo */
export function gridFromDrawing(diagram: Diagram, boxes: Record<string, Box>) {
  diagram.positions = null
  const grid: Record<string, GridCell> = (diagram.grid = {})
  const ids = [...diagram.nodes.keys(), ...diagram.groups.keys()].filter((id) => boxes[id])

  for (const siblings of Object.values(Object.groupBy(ids, (id) => diagram.parents.get(id) || '')) as string[][]) {
    const median = (size: 'width' | 'height') =>
      siblings.map((id) => boxes[id][size]).sort((a, b) => a - b)[siblings.length >> 1]
    /** quem está quase alinhado divide a mesma linha ou coluna */
    const bands = (axis: 'x' | 'y', size: number) => {
      const band: Record<string, number> = {}
      let count = 0
      let last: number | null = null
      for (const id of [...siblings].sort((a, b) => boxes[a][axis] - boxes[b][axis])) {
        if (last == null || boxes[id][axis] - last > Math.max(18, size * 0.4)) {
          count++
          last = boxes[id][axis]
        }
        band[id] = count
      }
      return band
    }
    const rows = bands('y', median('height'))
    const columns = bands('x', median('width'))
    const used = new Set<string>()
    for (const id of siblings.sort((a, b) => rows[a] - rows[b] || boxes[a].x - boxes[b].x)) {
      let column = columns[id]
      while (used.has(`${rows[id]},${column}`)) column++
      used.add(`${rows[id]},${column}`)
      grid[id] = { row: rows[id], column }
    }
  }
}
