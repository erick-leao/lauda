// O caminho das ligações quando os objetos são postos à mão; o Mermaid só sabe desenhar o arranjo dele.
import type { Box } from '../../domain/operations'

export type Pair = [x: number, y: number]

export interface Route {
  path: string
  middle: Pair
  start: Pair
  end: Pair
  isHorizontal: boolean
  /** para que lado vai: 1 ou -1 */
  sign: number
}

export interface RouteOptions {
  /** o espaço que a ponta de cada lado ocupa */
  startTrim: number
  endTrim: number
  /** quanto se afasta do meio de cada objeto, para duas ligações não ficarem uma em cima da outra */
  offset: Offsets
  curve?: string
}

/** no objeto em que a ligação começa e no objeto em que ela termina */
export type Offsets = [start: number, end: number]

const STRAIGHT = new Set(['linear'])
const ANGLED = new Set(['step', 'stepBefore', 'stepAfter', 'rounded'])

/** quanto há entre duas caixas de cada lado; negativo quando uma cobre a outra */
const gapsBetween = (from: Box, to: Box) => ({
  x: Math.abs(to.x - from.x) - (from.width + to.width) / 2,
  y: Math.abs(to.y - from.y) - (from.height + to.height) / 2,
})

/** a ligação sai pelos lados dos objetos, e não por cima ou por baixo */
export function runsSideways(from: Box, to: Box) {
  const { x, y } = gapsBetween(from, to)
  return x >= y
}

export function routeBetween(from: Box, to: Box, options: RouteOptions): Route {
  const { startTrim, endTrim, offset, curve = '' } = options
  const dx = to.x - from.x
  const dy = to.y - from.y
  const isHorizontal = runsSideways(from, to)
  const sign = Math.sign(isHorizontal ? dx : dy) || 1

  /** o ponto na borda de um objeto; direction diz de que lado dele */
  const edgeOf = (box: Box, direction: number, trim: number, aside: number): Pair =>
    isHorizontal
      ? [box.x + direction * (box.width / 2 + trim), box.y + aside]
      : [box.x + aside, box.y + direction * (box.height / 2 + trim)]
  const start = edgeOf(from, sign, startTrim, offset[0])
  const end = edgeOf(to, -sign, endTrim, offset[1])
  const middle: Pair = [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2]
  const route = { middle, start, end, isHorizontal, sign }

  if (STRAIGHT.has(curve)) return { ...route, path: `M${start}L${end}` }
  if (ANGLED.has(curve)) return { ...route, path: angledPath(route, curve === 'rounded') }

  const gap = gapsBetween(from, to)[isHorizontal ? 'x' : 'y']
  const reach = Math.max(18, Math.min(120, gap / 2))
  const pull = (point: Pair, by: number): Pair => (isHorizontal ? [point[0] + by, point[1]] : [point[0], point[1] + by])
  const startControl = pull(start, sign * reach)
  const endControl = pull(end, -sign * reach)
  const halfway = (axis: 0 | 1) => (start[axis] + 3 * startControl[axis] + 3 * endControl[axis] + end[axis]) / 8
  return { ...route, path: `M${start}C${startControl} ${endControl} ${end}`, middle: [halfway(0), halfway(1)] }
}

const PORT_SPACING = 36
/** o canto do objeto, em que nenhuma ligação encosta */
const CORNER = 18
/** duas pontas quase na mesma altura ficam na mesma: a linha sai reta */
const NEARLY_STRAIGHT = 26

/** divide cada lado de um objeto entre as ligações que chegam a ele, na ordem em que o outro lado está */
export function spreadEnds(edges: { from: Box; to: Box }[]): Offsets[] {
  const offsets = edges.map((): Offsets => [0, 0])
  const sides = new Map<Box, Record<string, { edge: number; end: 0 | 1; at: number }[]>>()
  edges.forEach(({ from, to }, edge) => {
    const axis = runsSideways(from, to) ? 'x' : 'y'
    const across = axis === 'x' ? 'y' : 'x'
    for (const [end, box, other] of [
      [0, from, to],
      [1, to, from],
    ] as const) {
      const ofBox = sides.get(box) ?? {}
      sides.set(box, ofBox)
      ;(ofBox[axis + Math.sign(other[axis] - box[axis])] ??= []).push({ edge, end, at: other[across] })
    }
  })
  for (const [box, ofBox] of sides)
    for (const [side, ends] of Object.entries(ofBox)) {
      const length = side[0] === 'x' ? box.height : box.width
      const spacing = Math.min(PORT_SPACING, (length - 2 * CORNER) / Math.max(1, ends.length - 1))
      ends.sort((a, b) => a.at - b.at || a.edge - b.edge)
      ends.forEach(({ edge, end }, i) => (offsets[edge][end] = (i - (ends.length - 1) / 2) * spacing))
    }

  edges.forEach(({ from, to }, i) => {
    const across = runsSideways(from, to) ? 'y' : 'x'
    const offset = offsets[i]
    const apart = to[across] + offset[1] - from[across] - offset[0]
    if (Math.abs(apart) > NEARLY_STRAIGHT) return
    offset[0] += apart / 2
    offset[1] -= apart / 2
  })
  return offsets
}

/** o caminho em degrau, com cantos retos ou arredondados */
function angledPath({ start, end, middle, isHorizontal, sign }: Omit<Route, 'path'>, isRounded: boolean) {
  const corners: [Pair, Pair] = isHorizontal
    ? [
        [middle[0], start[1]],
        [middle[0], end[1]],
      ]
    : [
        [start[0], middle[1]],
        [end[0], middle[1]],
      ]
  const along = isHorizontal ? end[0] - start[0] : end[1] - start[1]
  const across = isHorizontal ? end[1] - start[1] : end[0] - start[0]
  const side = Math.sign(across)
  const radius = isRounded ? Math.min(10, Math.abs(across) / 2, Math.abs(along) / 2) : 0
  if (!radius || !side) return `M${start}L${corners[0]}L${corners[1]}L${end}`

  /** um ponto antes ou depois do canto, na direção do caminho ou de lado */
  const near = ([x, y]: Pair, forward: number, sideways: number): Pair =>
    isHorizontal
      ? [x + forward * radius * sign, y + sideways * radius * side]
      : [x + sideways * radius * side, y + forward * radius * sign]
  const [first, second] = corners
  return (
    `M${start}L${near(first, -1, 0)}Q${first} ${near(first, 0, 1)}` +
    `L${near(second, 0, -1)}Q${second} ${near(second, 1, 0)}L${end}`
  )
}

/** o espaço que cada ponta de seta do Mermaid ocupa */
export function markerSize(marker: string | null) {
  if (!marker) return 0
  if (/extension|composition|aggregation/.test(marker)) return 17
  if (/dependency/.test(marker)) return 6
  if (/lollipop/.test(marker)) return 13
  if (/point/i.test(marker)) return 4
  if (/circle|cross/i.test(marker)) return 5
  return /barb/.test(marker) ? 1 : 0
}
