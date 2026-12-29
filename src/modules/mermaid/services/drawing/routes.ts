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
  /** quanto se afasta do meio, para duas ligações iguais não ficarem uma em cima da outra */
  offset: number
  curve?: string
}

const STRAIGHT = new Set(['linear'])
const ANGLED = new Set(['step', 'stepBefore', 'stepAfter', 'rounded'])

export function routeBetween(from: Box, to: Box, options: RouteOptions): Route {
  const { startTrim, endTrim, offset, curve = '' } = options
  const dx = to.x - from.x
  const dy = to.y - from.y
  const isHorizontal = Math.abs(dx) - (from.width + to.width) / 2 >= Math.abs(dy) - (from.height + to.height) / 2
  const sign = Math.sign(isHorizontal ? dx : dy) || 1

  /** o ponto na borda de um objeto; direction diz de que lado dele */
  const edgeOf = (box: Box, direction: number, trim: number): Pair =>
    isHorizontal
      ? [box.x + direction * (box.width / 2 + trim), box.y + offset]
      : [box.x + offset, box.y + direction * (box.height / 2 + trim)]
  const start = edgeOf(from, sign, startTrim)
  const end = edgeOf(to, -sign, endTrim)
  const middle: Pair = [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2]
  const route = { middle, start, end, isHorizontal, sign }

  if (STRAIGHT.has(curve)) return { ...route, path: `M${start}L${end}` }
  if (ANGLED.has(curve)) return { ...route, path: angledPath(route, curve === 'rounded') }

  const gap = isHorizontal ? Math.abs(dx) - (from.width + to.width) / 2 : Math.abs(dy) - (from.height + to.height) / 2
  const reach = Math.max(18, Math.min(120, gap / 2))
  const pull = (point: Pair, by: number): Pair => (isHorizontal ? [point[0] + by, point[1]] : [point[0], point[1] + by])
  const startControl = pull(start, sign * reach)
  const endControl = pull(end, -sign * reach)
  const halfway = (axis: 0 | 1) => (start[axis] + 3 * startControl[axis] + 3 * endControl[axis] + end[axis]) / 8
  return { ...route, path: `M${start}C${startControl} ${endControl} ${end}`, middle: [halfway(0), halfway(1)] }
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
