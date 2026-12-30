// Contornos como listas de pontos, para o corpo do Laudinho poder envergar.
import type { Point } from '../types/mascot.types'

/** onde os pés tocam, nas medidas do desenho */
export const FLOOR = 147

export const mix = (from: number, to: number, part: number) => from + (to - from) * part
export const round = (value: number) => Math.round(value * 100) / 100

const steps = (count: number) => Array.from({ length: count + 1 }, (_, i) => i / count)

/** um arco, com os ângulos em graus */
export const arc = (x: number, y: number, radius: number, from: number, to: number): Point[] =>
  steps(8).map((part) => {
    const angle = (mix(from, to, part) * Math.PI) / 180
    return [x + radius * Math.cos(angle), y + radius * Math.sin(angle)]
  })

export const line = (x1: number, y1: number, x2: number, y2: number, count = 12): Point[] =>
  steps(count).map((part) => [mix(x1, x2, part), mix(y1, y2, part)])

/** um trecho de curva: os dois pontos que o puxam e aquele em que ele termina */
type Bend = [x1: number, y1: number, x2: number, y2: number, x: number, y: number]

/** curvas de Bézier em sequência */
export function curve(start: Point, ...bends: Bend[]): Point[] {
  const points = [start]
  let [x0, y0] = start
  for (const [x1, y1, x2, y2, x, y] of bends) {
    for (const t of steps(10).slice(1)) {
      const u = 1 - t
      const weights = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]
      const along = (...values: number[]) => values.reduce((sum, value, i) => sum + value * weights[i], 0)
      points.push([along(x0, x1, x2, x), along(y0, y1, y2, y)])
    }
    ;[x0, y0] = [x, y]
  }
  return points
}
