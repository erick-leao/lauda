// Onde um objeto cai: em que grupo, em que linha e coluna da grade ou em que ponto livre.
import { childrenOf, isInside, type Box, type Diagram, type GridCell, type Point } from '@/modules/mermaid'
import type { PositionMode, Side } from '../types/diagram-editor.types'

export type Boxes = Record<string, Box>

export const SIDES: Record<Side, Point> = {
  top: { x: 0, y: -1 },
  right: { x: 1, y: 0 },
  bottom: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
}

export const area = (box: Box) => box.width * box.height

export const contains = (box: Box, { x, y }: Point, margin = 0) =>
  Math.abs(x - box.x) <= box.width / 2 + margin && Math.abs(y - box.y) <= box.height / 2 + margin

const smallestFirst = (boxes: Boxes) => (a: string, b: string) => area(boxes[a]) - area(boxes[b])

export function positionModeOf(diagram: Diagram | null): PositionMode {
  if (diagram?.grid) return 'grid'
  return Object.keys(diagram?.positions ?? {}).length ? 'free' : 'auto'
}

/** o menor grupo debaixo do ponto, sem contar o que está sendo levado */
export function groupUnder(point: Point, diagram: Diagram, boxes: Boxes, moving: string[] = []): string | null {
  const isMoving = (id: string) => moving.some((other) => other === id || isInside(diagram, id, other))
  return (
    Object.keys(boxes)
      .filter((id) => boxes[id].isGroup && !isMoving(id) && contains(boxes[id], point))
      .sort(smallestFirst(boxes))[0] ?? null
  )
}

/** solta os objetos do arranjo automático: cada um passa a ter a posição em que está desenhado */
export function freezePositions(diagram: Diagram, boxes: Boxes, isFolded: (id: string) => boolean) {
  diagram.grid = null
  const positions = (diagram.positions ??= {})
  for (const [id, { x, y }] of Object.entries(boxes))
    if (diagram.nodes.has(id) || isFolded(id)) positions[id] ??= { x, y }
  return positions
}

// ---- grade

export interface CellTarget {
  cell: GridCell
  /** o retângulo que mostra o lugar; entre duas linhas ou colunas, é só uma faixa */
  box: Box
  isBetween: boolean
  /** quem já está nesta linha e coluna */
  occupant?: string
}

/** o que se imagina para o tamanho de um objeto que ainda não existe */
const NEW_BOX: Box = { x: 0, y: 0, width: 120, height: 40 }
const TOLERANCE = 8
const GAP = 30
const STRIP = 8

interface Track {
  index: number
  start: number
  end: number
}

interface TrackTarget {
  /** meia linha ou coluna quer dizer uma nova, entre duas */
  index: number
  center: number
  isBetween?: boolean
}

function trackUnder(tracks: Track[], value: number, size: number): TrackTarget {
  const first = tracks[0]
  const last = tracks.at(-1)!
  if (value < first.start - TOLERANCE) return { index: first.index - 0.5, center: first.start - GAP - size / 2 }
  if (value > last.end + TOLERANCE) return { index: last.index + 1, center: last.end + GAP + size / 2 }
  for (const [i, track] of tracks.entries()) {
    const next = tracks[i + 1]
    if (value >= track.start - TOLERANCE && value <= track.end + TOLERANCE)
      return { index: track.index, center: (track.start + track.end) / 2 }
    if (next && value < next.start - TOLERANCE)
      return { index: track.index + 0.5, center: (track.end + next.start) / 2, isBetween: true }
  }
  return { index: last.index, center: (last.start + last.end) / 2 }
}

/** em que linha e coluna do grupo o objeto vai cair */
export function cellUnder(
  point: Point,
  { diagram, boxes, group, id }: { diagram: Diagram; boxes: Boxes; group: string | null; id?: string },
): CellTarget {
  const grid = diagram.grid!
  const own = (id && boxes[id]) || NEW_BOX
  const siblings = [...diagram.nodes.keys(), ...diagram.groups.keys()].filter(
    (other) => other !== id && boxes[other] && grid[other] && (diagram.parents.get(other) || null) === group,
  )
  if (!siblings.length) {
    const { x, y } = (group && boxes[group]) || point
    return { cell: { row: 1, column: 1 }, box: { ...own, x, y }, isBetween: false }
  }

  const tracksOf = (axis: 'row' | 'column', center: 'x' | 'y', size: 'width' | 'height') => {
    const tracks = new Map<number, Track>()
    for (const other of siblings) {
      const index = grid[other][axis]
      const box = boxes[other]
      const track = tracks.get(index) ?? { index, start: Infinity, end: -Infinity }
      track.start = Math.min(track.start, box[center] - box[size] / 2)
      track.end = Math.max(track.end, box[center] + box[size] / 2)
      tracks.set(index, track)
    }
    return [...tracks.values()].sort((a, b) => a.index - b.index)
  }
  const column = trackUnder(tracksOf('column', 'x', 'width'), point.x, own.width)
  const row = trackUnder(tracksOf('row', 'y', 'height'), point.y, own.height)
  return {
    cell: { row: row.index, column: column.index },
    box: {
      x: column.center,
      y: row.center,
      width: column.isBetween ? STRIP : own.width,
      height: row.isBetween ? STRIP : own.height,
    },
    isBetween: !!(column.isBetween || row.isBetween),
    occupant: siblings.find((other) => grid[other].row === row.index && grid[other].column === column.index),
  }
}

/** a célula de um objeto criado sem apontar o lugar: ao lado do que o criou ou numa linha nova */
export function nextCell(diagram: Diagram, group: string | null, from: string | undefined, side: Side): GridCell {
  const grid = diagram.grid!
  const siblings = Object.keys(grid).filter((id) => (diagram.parents.get(id) || null) === group)
  const origin = from ? grid[from] : undefined
  if (!origin) return { row: Math.max(0, ...siblings.map((id) => grid[id].row)) + 1, column: 1 }

  const isBusy = ({ row, column }: GridCell) =>
    siblings.some((id) => grid[id].row === row && grid[id].column === column)
  const { x, y } = SIDES[side]
  const cell = { row: origin.row + y, column: origin.column + x }
  if (cell.row < 1) cell.row = 0.5
  if (cell.column < 1) cell.column = 0.5
  for (let tries = 0; isBusy(cell) && tries < 50; tries++) {
    if (x) cell.row++
    else cell.column++
  }
  return cell
}

// ---- livre

/** desvia do que já está desenhado, para baixo ou para o lado */
export function freeSpot(start: Point, boxes: Boxes, side: Side, isInGroup: boolean): Point {
  const spot = { ...start }
  const isTaken = () =>
    Object.values(boxes).some(
      (box) =>
        !(box.isGroup && isInGroup) &&
        Math.abs(box.x - spot.x) < box.width / 2 + 70 &&
        Math.abs(box.y - spot.y) < box.height / 2 + 36,
    )
  for (let tries = 0; isTaken() && tries < 30; tries++) {
    if (SIDES[side].x) spot.y += 40
    else spot.x += 60
  }
  return spot
}

/** ao lado do objeto que cria o outro */
export function spotBeside(box: Box, side: Side): Point {
  const { x, y } = SIDES[side]
  return { x: box.x + x * (box.width / 2 + 130), y: box.y + y * (box.height / 2 + 90) }
}

/** embaixo do que já está no grupo */
export function spotInside(group: string, diagram: Diagram, boxes: Boxes, isFree: boolean): Point {
  const box = boxes[group]
  const bottoms = childrenOf(diagram, group)
    .filter((id) => boxes[id])
    .map((id) => boxes[id].y + boxes[id].height / 2)
  const lowest = bottoms.length ? Math.max(...bottoms) : box.y
  return { x: box.x, y: Math.min(lowest + (isFree ? 40 : 10), box.y + box.height / 2 - 2) }
}
