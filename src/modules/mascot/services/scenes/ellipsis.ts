import { t } from '@/config/i18n'
import { FLOOR, mix } from '../../domain/shapes'
import { falling, type Scene } from '../stage'

const DOT = '<circle class="ink" r="9"/>'
const LINE = FLOOR - 8

/** pontos caem na cabeça dele até virar reticências. O guarda-chuva é um ^ */
export const ellipsis: Scene = {
  caught: t('Quem jogou esse ponto final?'),
  async play(show) {
    const { buddy, top } = show
    await show.walk(-30)
    const head = 50 + buddy.x
    const fall = async (to: number, height = top) => {
      const dot = show.prop(DOT).put({ x: head, y: -230 })
      await dot.move({ y: height - 8 }, 460, falling)
      return { dot, roll: () => dot.toss([to, LINE], 620, 44) }
    }
    const bump = async (to: number) => {
      const { roll } = await fall(to)
      buddy.rouse()
      buddy.to.flat = 0.42
      buddy.feel('dizzy', 1200)
      show.aside(roll())
      await show.wait(200)
      buddy.to.flat = 0
      buddy.wake()
    }

    buddy.sleep()
    await show.wait(1900)
    await bump(128)
    await show.wait(1300)
    buddy.look(128, 150)
    await show.wait(900)
    buddy.sleep()
    await show.wait(1500)
    await bump(156)
    await show.wait(1200)
    buddy.look(156, 150)
    buddy.feel('effort', 900)
    await show.wait(1000)
    buddy.gaze(0, -1)
    await show.wait(700)

    // na terceira vez ele já sabe
    const apex = top - 70
    const umbrella = show.text('^', head + 30, top + 84, { size: 90 }).put({ scaleX: 0.3 })
    const handle = show.prop(`<path class="rod" d="M0 0 50 ${88 - apex}"/>`, { isBehind: true })
    buddy.reach(null, [head + 54, 88])
    await show.tween(240, (part) => {
      umbrella.put({ x: mix(head + 40, head + 4, part), scaleX: mix(0.3, 3, part), scaleY: mix(1, 2.35, part) })
      handle.put({ x: mix(head + 50, head + 4, part), y: mix(70, apex, part), scaleY: mix(0.1, 1, part) })
    })
    buddy.smile(1600)
    const { dot, roll } = await fall(184, apex)
    buddy.speed.squash += 3
    buddy.look(184, 120)
    await roll()
    await show.wait(250)
    dot.put({ x: 184 })
    buddy.hop(0.6)
    await show.wait(1100)
    umbrella.throwAway([-170, FLOOR + 40], 640, 80, -260)
    handle.leave(120)
    buddy.reach()
    await show.wait(700)

    // reticências pedem uma continuação
    buddy.gaze(0, -1)
    const comma = show.text(',', head, -230, { size: 120 })
    await comma.move({ y: top + 14 }, 480, falling)
    buddy.to.flat = 0.5
    buddy.feel('dizzy', 1700)
    comma.throwAway([-150, FLOOR + 50], 700, 60, -320)
    await show.wait(260)
    buddy.to.flat = 0
    buddy.wake()
    await show.wait(1700)
    await show.walk(0)
  },
}
