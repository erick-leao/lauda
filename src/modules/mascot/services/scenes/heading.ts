import { t } from '@/config/i18n'
import { FLOOR, mix } from '../../domain/shapes'
import { falling, type Scene } from '../stage'

const RIGHT = 172

/** ele levanta títulos. No Markdown, quanto menos #, maior o título */
export const heading: Scene = {
  caught: t('Ufa! Esse título estava pesado.'),
  async play(show) {
    const { buddy, top } = show
    const lifts = [
      { mark: '###', size: 30, half: 24, duration: 480 },
      { mark: '##', size: 56, half: 28, duration: 1000 },
    ]
    for (const { mark, size, half, duration } of lifts) {
      const isHeavy = size > 40
      const title = show.text(mark, RIGHT, -190, { size })
      buddy.look(RIGHT, -100)
      await title.move({ y: FLOOR - 1 }, 520, falling)
      show.thud(size / 60)
      buddy.look(RIGHT, 120)
      await show.wait(420)
      await show.walk(34)
      show.carry(title, half)
      await show.wait(320)
      if (isHeavy) buddy.feel('effort')
      await show.tween(duration, (part) => {
        title.put({ x: mix(RIGHT, 84, part), y: mix(FLOOR - 1, top - 6, part) })
        show.carry(title, half)
        buddy.look(title.x, title.y)
      })
      buddy.feel('calm')
      buddy.smile(700)
      await show.wait(isHeavy ? 900 : 600)
      buddy.reach()
      title.throwAway([-190, FLOOR + 30], 700, 40, -200)
      buddy.look(-150, 60)
      await show.wait(500)
      await show.walk(0)
    }

    const title = show.text('#', RIGHT, -260, { size: 150 })
    buddy.look(RIGHT, -160)
    await title.move({ y: FLOOR - 1 }, 560, falling)
    show.thud(1.8)
    buddy.feel('surprise', 900)
    show.shout()
    await show.wait(1000)
    await show.walk(26)
    const shake = (duration: number, height: number) =>
      show.tween(duration, (_, time) => {
        title.put({ x: RIGHT + Math.sin(time * 60) * 1.6, y: FLOOR - 1 - height * Math.sin(time * Math.PI) })
        show.carry(title, 36, -40)
      })
    buddy.feel('effort')
    await shake(1000, 7)
    await show.wait(300)
    await shake(700, 12)
    await show.tween(620, (part) => {
      title.put({ x: mix(RIGHT, 78, part), y: mix(FLOOR - 1, top - 4, part) })
      show.carry(title, 36, -6)
    })
    await show.tween(1100, (_, time) => {
      title.put({ x: 78 + Math.sin(time * 70) * (1 + time * 3), turn: Math.sin(time * 22) * 3 })
      show.carry(title, 36, -6)
    })
    // e o título ganha
    buddy.reach()
    buddy.to.flat = 1
    buddy.feel('dizzy')
    await title.move({ y: 88, turn: 0 }, 130, falling)
    await show.wait(1700)
    title.throwAway([260, FLOOR + 60], 800, 60, 160)
    await show.wait(260)
    buddy.to.flat = 0
    buddy.wake()
    await show.wait(1500)
    buddy.feel('calm')
    await show.walk(0)
  },
}
