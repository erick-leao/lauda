import { t } from '@/config/i18n'
import { clamp } from '@/utils/text'
import { FLOOR, mix } from '../../domain/shapes'
import { steady, type Scene } from '../stage'
import { openSea } from './sea'

const SEA = 172

/** ele pesca no ~~~. O peixe pequeno volta para a água; o grande leva a vara */
export const fishing: Scene = {
  caught: t('O peixe era deste tamanho, juro!'),
  async play(show) {
    const { buddy, top } = show
    await show.walk(-34)
    const sea = openSea(show, SEA)
    const rod = show.prop('<path class="rod"/><path class="string"/>')
    const hook = show.text('J', 0, 0, { size: 20 })
    const line = { bend: 0, depth: 0 }
    const draw = () => {
      const handX = 116 + buddy.x
      const handY = 96
      const tipX = handX + 62 - line.bend * 12
      const tipY = 22 + line.bend * 52
      const hookY = 128 + line.depth
      const [stick, string] = rod.node.children
      stick.setAttribute(
        'd',
        `M${handX - 12} ${handY + 14}Q${handX + 22} ${handY - 48 - line.bend * 12} ${tipX} ${tipY}`,
      )
      string.setAttribute('d', `M${tipX} ${tipY}Q${mix(tipX, SEA, 0.4)} ${mix(tipY, hookY, 0.7)} ${SEA} ${hookY}`)
      hook.put({ x: SEA - 1, y: hookY + 14 })
      buddy.reach(null, [handX, handY])
    }
    const flow = (duration: number, run: (part: number, time: number) => void) =>
      sea.flow(duration, (part, time) => {
        run(part, time)
        draw()
      })
    const waitForFish = (duration: number) =>
      flow(duration, (_, time) => {
        line.depth = Math.sin(time * 9) * 3
      })

    buddy.look(SEA, 130)
    await flow(500, (part) => sea.fill(part))
    await waitForFish(2600)

    // o peixe pequeno
    show.shout()
    buddy.feel('surprise', 500)
    await flow(420, (part, time) => {
      line.bend = 0.5 * part + Math.sin(time * 30) * 0.06
      line.depth = 10 * part
    })
    const small = show.text('<><', SEA, 150, { size: 26 })
    await flow(520, (part) => {
      line.bend = 0.5 - 0.5 * part
      line.depth = 10 - 62 * part
      small.put({ y: 164 - 62 * part, turn: -70 * part })
    })
    buddy.smile(1300)
    await flow(1200, (_, time) => small.put({ turn: -70 + Math.sin(time * 26) * 14 }))
    buddy.look(SEA, 150)
    small.throwAway([190, FLOOR + 4], 520, 30, -110)
    await flow(900, (part) => {
      line.depth = -52 + 52 * part
    })
    await waitForFish(2200)

    // o peixe grande
    show.shout('!!', 900)
    buddy.feel('effort')
    const from = buddy.x
    await flow(1500, (part, time) => {
      line.bend = clamp(time * 3, 0, 1) + Math.sin(time * 50) * 0.05
      line.depth = 16
      buddy.x = from + 30 * part + Math.sin(time * 44) * 1.5
      buddy.to.bend = -0.6
    })
    buddy.feel('surprise')
    buddy.reach()
    const big = show.text('<º)))><', SEA, FLOOR, { size: 46 })
    const height = FLOOR - top + 34
    await show.tween(
      1250,
      (part) => {
        const x = mix(178, -150, part)
        const y = mix(FLOOR, FLOOR + 6, part) - 4 * height * part * (1 - part)
        const opacity = clamp((1 - part) * 8, 0, 1)
        big.put({ x, y, turn: mix(38, -38, part), opacity })
        // a vara vai junto, na boca dele
        rod.put({ x: x - 200, y: y - 60, opacity })
        hook.put({ opacity: 0 })
        buddy.look(x, y)
      },
      steady,
    )
    big.leave(60)
    rod.leave(60)
    buddy.feel('sad')
    sea.leave()
    await show.wait(500)
    buddy.gaze(0, 0)
    await show.wait(1100)
    buddy.blink()
    await show.wait(900)
    buddy.feel('calm')
    await show.walk(0)
  },
}
