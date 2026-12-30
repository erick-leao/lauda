import { t } from '@/config/i18n'
import { FLOOR } from '../../domain/shapes'
import type { Point } from '../../types/mascot.types'
import type { Prop, Scene } from '../stage'

const FENCE = 172
const LANDINGS = [150, -70, 190]
const markup = (label: string) => `
  <path d="M-12-6v8M-4-6v8M6-6v8M13-6v8"/>
  <g><circle cx="-13" cy="-15" r="9"/><circle cx="-4" cy="-21" r="10"/><circle cx="8" cy="-20" r="10"/>
    <circle cx="14" cy="-13" r="8"/><rect x="-18" y="-20" width="34" height="16" rx="8"/></g>
  <ellipse cx="-22" cy="-17" rx="7" ry="8"/>
  <text x="1" y="-8" font-size="17" text-anchor="middle">${label}</text>`

/** ele cochila e conta carneirinhos, numa lista numerada que pula a cerca # */
export const sheep: Scene = {
  caught: t('Contei até 3 e apaguei.'),
  async play(show) {
    const { buddy, top } = show
    const fence = show.text('#', FENCE, FLOOR + 1, { size: 62 }).put({ opacity: 0 })
    await show.walk(-46)
    show.aside(fence.move({ opacity: 1 }, 400))
    buddy.sleep()
    await show.wait(1600)

    /** o alto da cabeça dele enquanto cochila */
    const head = buddy.skin.hasArms ? 18 : 24
    const pile: Prop[] = []
    for (let i = 0; i < 3; i++) {
      const animal = show.prop(markup(`${i + 1}.`), { name: 'sheep' }).put({ x: 300, y: FLOOR, opacity: 0 })
      show.aside(animal.move({ opacity: 1 }, 200))
      const jumps: [to: Point, duration: number, height: number][] = [
        [[256, FLOOR], 260, 12],
        [[214, FLOOR], 260, 12],
        [[126, FLOOR], 560, 84],
        [[100, FLOOR], 240, 12],
        [[head, 22 + top * 0.4 - i * 29], 480, 60 + i * 26],
      ]
      for (const jump of jumps) await animal.toss(...jump)
      buddy.speed.squash += 3
      buddy.to.flat = 0.1 * (i + 1)
      buddy.wake()
      pile.push(animal)
      await show.wait(260)
    }
    await show.tween(1500, (_, time) =>
      pile.forEach((animal, i) => {
        const sway = Math.sin(time * 13) * (i + 1) * time
        animal.put({ x: head + sway * 4, turn: sway * 3 })
      }),
    )
    pile.forEach((animal, i) => {
      animal.put({ turn: 0 })
      show.aside(animal.toss([LANDINGS[i], FLOOR], 520, 40))
    })
    buddy.to.flat = 0
    buddy.rouse()
    buddy.feel('surprise', 900)
    show.shout()
    await show.wait(900)
    buddy.look(150, 130)
    await show.wait(500)
    await Promise.all(
      pile.map(async (animal, i) => {
        const way = i === 1 ? -1 : 1
        if (way > 0) {
          animal.put({ scaleX: -1 })
          // o número não vira do avesso
          animal.node.lastElementChild!.setAttribute('transform', 'scale(-1 1)')
        }
        await show.wait(i * 120)
        for (let k = 0; k < 4; k++) await animal.toss([animal.x + way * 34, FLOOR], 210, 16)
        animal.leave(160)
      }),
    )
    buddy.feel('sad', 900)
    buddy.gaze(0, 0)
    await show.wait(900)
    fence.leave(300)
    await show.walk(0)
  },
}
