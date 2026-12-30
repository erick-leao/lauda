import { t } from '@/config/i18n'
import { FLOOR } from '../../domain/shapes'
import type { Scene } from '../stage'

/** ele tenta pegar o cursor do texto, que foge e ri dele */
export const caret: Scene = {
  caught: t('Um dia eu pego esse cursor.'),
  async play(show) {
    const { buddy, top } = show
    const bar = show.prop('<rect class="ink" x="-4" y="-74" width="8" height="74" rx="2"/>').put({ opacity: 0 })
    const appear = (x: number, y = FLOOR - 4) => bar.put({ x, y, opacity: 1 })
    const hide = () => bar.put({ opacity: 0 })
    const blink = async (times: number) => {
      for (let i = 0; i < times; i++) {
        await show.wait(330)
        hide()
        await show.wait(240)
        bar.put({ opacity: 1 })
      }
    }

    appear(150)
    buddy.look(150, 100)
    await blink(2)
    await show.walk(22)
    buddy.reach(null, [148, 104])
    await show.wait(150)
    hide()
    buddy.feel('surprise', 500)
    await show.wait(420)
    buddy.reach()
    appear(-52)
    await show.wait(260)
    buddy.look(-52, 100)
    await blink(1)
    await show.walk(-20, 420)
    buddy.reach([-50, 104])
    await show.wait(130)
    hide()
    buddy.feel('surprise', 400)
    await show.wait(300)
    appear(158)
    buddy.reach()
    await show.walk(38, 420)
    buddy.reach([150, 90], [156, 112])
    await show.wait(110)
    hide()
    await show.wait(500)

    // finge que desistiu
    buddy.reach([62 + buddy.x, 104], [38 + buddy.x, 108])
    buddy.feel('sad')
    buddy.gaze(0, 0.2)
    await show.wait(900)
    appear(56 + buddy.x, top - 8).put({ scaleY: 0.62 })
    await blink(1)
    buddy.gaze(0, -1)
    buddy.feel('calm')
    await show.wait(420)
    buddy.hop(0.5)
    buddy.reach([48 + buddy.x, top - 26], [64 + buddy.x, top - 22])
    await show.wait(120)
    hide()
    await show.wait(500)
    buddy.reach()
    await show.walk(0)

    // e o cursor ri dele, como se ri por escrito
    const start = -112
    const sound = t('k§a letra que se repete no riso escrito')
    const laugh = show.text('', start, FLOOR - 5, { size: 38, anchor: 'start' })
    for (let i = 1; i <= 13; i++) {
      laugh.write(sound.repeat(13).slice(0, i))
      appear(start + 6 + i * 22.8)
      buddy.look(bar.x, 130)
      await show.wait(i < 4 ? 170 : 75)
    }
    buddy.feel('surprise', 700)
    await blink(2)
    buddy.smile(1500)
    buddy.hop(0.5)
    await show.wait(1500)
    laugh.leave(300)
    bar.leave(300)
    await show.wait(300)
  },
}
