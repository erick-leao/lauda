import { t } from '@/config/i18n'
import { FLOOR, mix } from '../../domain/shapes'
import type { Point } from '../../types/mascot.types'
import { falling, type Scene } from '../stage'

const BOX = 168

/** ele marca a tarefa jogando o x na caixinha */
export const task: Scene = {
  caught: t('Você viu essa cesta?'),
  async play(show) {
    const { buddy, top } = show
    const box = show.text('[ ]', BOX, -120, { size: 58 })
    buddy.look(BOX, -60)
    await box.move({ y: 58 }, 480, falling)
    await box.move({ y: 50 }, 180)
    await show.walk(-44)
    const [startX, startY]: Point = [104 + buddy.x, 66]
    const take = async () => {
      const mark = show.text('x', startX, 190, { size: 44 }).put({ opacity: 0 })
      buddy.look(startX, 120)
      buddy.reach(null, [startX, 118])
      await mark.move({ y: 128, opacity: 1 }, 260)
      await show.tween(320, (part) => {
        mark.put({ y: mix(128, startY, part) })
        buddy.reach(null, [startX, mark.y - 10])
      })
      buddy.look(BOX, 40)
      await show.wait(480)
      return mark
    }
    const swing = async () => {
      buddy.reach(null, [startX - 26, 52])
      await show.wait(150)
      buddy.reach(null, [startX + 18, 30])
      show.aside(show.wait(260).then(() => buddy.reach()))
    }

    // na beirada
    const first = await take()
    await swing()
    await first.toss([150, 26], 460, 66, 220)
    show.aside(box.move({ turn: 7 }, 90).then(() => box.move({ turn: 0 }, 260)))
    buddy.feel('surprise', 600)
    first.throwAway([98, FLOOR + 40], 460, 40, -200)
    await show.wait(960)

    // na própria cabeça
    const second = await take()
    await swing()
    buddy.look(20, -160)
    await second.toss([50 + buddy.x, top - 2], 900, 130, 540)
    buddy.to.flat = 0.32
    buddy.feel('dizzy', 1100)
    second.throwAway([-130, FLOOR + 40], 560, 50, -300)
    await show.wait(180)
    buddy.to.flat = 0
    buddy.wake()
    await show.wait(1300)

    // sem olhar
    const third = await take()
    buddy.gaze(-0.9, 0)
    await show.wait(700)
    buddy.to.eyes = 0
    buddy.wake()
    await swing()
    await third.toss([BOX, 50], 820, 120, 720)
    third.leave(10)
    box.write('[x]')
    buddy.to.eyes = 1
    show.thud(0.4)
    buddy.look(BOX, 40)
    buddy.feel('surprise', 420)
    await show.wait(520)
    buddy.cheer()
    buddy.throwPaper(BOX, 30, 12)
    await show.wait(2300)
    show.aside(box.move({ y: -160, opacity: 0 }, 420, falling))
    await show.walk(0)
  },
}
