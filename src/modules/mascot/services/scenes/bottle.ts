import { t } from '@/config/i18n'
import { FLOOR, mix } from '../../domain/shapes'
import { steady, type Scene } from '../stage'
import { openSea } from './sea'

const SEA = 176
const BOTTLE = `
  <path class="glass-bottle" d="M-12 0a5 5 0 0 1-5-5v-30c0-9 9-9 9-17v-8h16v8c0 8 9 8 9 17v30a5 5 0 0 1-5 5z"/>
  <rect class="cork" x="-6" y="-68" width="12" height="11" rx="2"/><rect class="note" x="-8" y="-34" width="16" height="26" rx="2"/>`

/** o bilhete da garrafa manda virar a folha, dos dois lados. Lauda é a face de uma folha */
export const bottle: Scene = {
  caught: t('O bilhete mandava virar a folha. E virar. E virar.'),
  async play(show) {
    const { buddy, top } = show
    await show.walk(-30)
    const sea = openSea(show, SEA)
    buddy.look(SEA, 140)
    await sea.flow(600, (part) => sea.fill(part))
    const flask = show.prop(BOTTLE).put({ x: 330, y: FLOOR - 2, turn: 24, opacity: 0 })
    await sea.flow(2400, (part, time) =>
      flask.put({
        x: mix(330, SEA, part),
        y: FLOOR - 4 + Math.sin(time * 14) * 3,
        turn: 24 + Math.sin(time * 12) * 9,
        opacity: Math.min(1, time * 5),
      }),
    )
    show.shout('?', 700)
    await sea.flow(500)
    await show.walk(4, 500)
    buddy.reach(null, [SEA - 12, 118])
    await show.wait(320)
    sea.leave()
    await show.tween(420, (part) => {
      flask.put({ x: mix(SEA, 128, part), y: mix(FLOOR - 4, 84, part), turn: mix(24, 0, part) })
      buddy.reach(null, [flask.x - 14, flask.y - 24])
    })
    buddy.gaze(0.8, 0)
    // a rolha salta
    flask.node.children[1].setAttribute('visibility', 'hidden')
    show
      .prop('<rect class="cork" x="-6" y="-5" width="12" height="11" rx="2"/>')
      .put({ x: 128, y: 20 })
      .throwAway([230, FLOOR + 30], 700, 70, 500)
    show.thud(0.4)
    await show.wait(420)

    const page = show.prop(
      `<rect class="page" x="-41" y="-27" width="82" height="54" rx="5"/><text class="written" y="8" font-size="23" text-anchor="middle"></text>`,
    )
    const [, words] = page.node.children
    words.textContent = t('vire§o que o bilhete manda fazer com a folha')
    flask.node.children[2].setAttribute('visibility', 'hidden')
    flask.throwAway([260, FLOOR + 40], 700, 40, 240)
    const place = { x: 50 + buddy.x, y: 112 }
    page.put({ x: 128, y: 40, scaleX: 0.2, scaleY: 0.2 })
    await page.move({ ...place, scaleX: 1, scaleY: 1 }, 420)
    const hold = (width: number) =>
      buddy.reach([place.x - 44 * width, place.y + 4], [place.x + 44 * width, place.y + 4])
    hold(1)
    buddy.gaze(0, 0.9)
    await show.wait(1400)
    /** a folha vira, e do outro lado está escrito a mesma coisa */
    const flip = (duration: number) =>
      show.tween(
        duration,
        (part) => {
          const width = Math.abs(Math.cos(part * Math.PI))
          page.put({ scaleX: Math.max(0.04, width) })
          hold(Math.max(0.3, width))
        },
        steady,
      )
    for (const [turn, rest] of [
      [520, 1100],
      [480, 800],
      [400, 420],
      [300, 220],
      [220, 120],
      [180, 60],
      [150, 30],
      [130, 0],
      [120, 0],
      [110, 0],
      [110, 0],
    ]) {
      await flip(turn)
      buddy.gaze(Math.sin(turn) * 0.4, 0.9)
      if (rest === 420) buddy.feel('surprise')
      if (rest) await show.wait(rest)
    }
    buddy.feel('dizzy')
    buddy.reach()
    page.throwAway([-150, FLOOR + 50], 900, 100 - top, -540)
    await show.tween(1500, (_, time) => {
      buddy.to.slant = Math.sin(time * 15) * 0.3 * (1 - time)
      buddy.wake()
    })
    buddy.feel('calm')
    await show.walk(0)
  },
}
