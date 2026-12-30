// O mar das cenas, feito de ~~~.
import { FLOOR } from '../../domain/shapes'
import type { Show } from '../stage'

const WAVES = [{ tone: undefined }, { tone: 'soft' as const }]

/** duas ondas que vão e vêm em volta de um ponto do chão */
export function openSea(show: Show, x: number, text = '~~~~~') {
  const waves = WAVES.map(({ tone }, i) =>
    show.text(text, x, FLOOR - 1 + i * 12, { size: 34, tone }).put({ opacity: 0 }),
  )
  let clock = 0
  const sway = () => waves.forEach((wave, i) => wave.put({ x: x + Math.sin(clock * 2 + i * 2) * 5 }))
  return {
    /** o tempo passa na água enquanto algo muda */
    flow(duration: number, run: (part: number, time: number) => void = () => {}) {
      const from = clock
      return show.tween(duration, (part, time) => {
        clock = from + (duration / 1000) * time
        sway()
        run(part, time)
      })
    },
    fill: (opacity: number) => waves.forEach((wave) => wave.put({ opacity })),
    leave: () => waves.forEach((wave) => wave.leave(500)),
  }
}
