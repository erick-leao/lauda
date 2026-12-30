import { t } from '@/config/i18n'
import { FLOOR } from '../../domain/shapes'
import { falling, type Scene, type Show } from '../stage'

/** os sinais caem um de cada lado, como no Markdown */
async function drop(show: Show, mark: string, size: number) {
  const marks = [-1, 1].map((side) => show.text(mark, 50 + side * 98, -190, { size }))
  show.buddy.look(150, -80)
  await Promise.all(marks.map((prop) => prop.move({ y: 84 }, 420, falling)))
  const lift = () =>
    marks.forEach((prop) => show.aside(prop.move({ y: -200, opacity: 0 }, 420, falling).then(() => prop.leave(20))))
  return { marks, lift }
}

/** entre asteriscos ele fica em itálico e em negrito; entre crases, vira código; e ninguém o risca */
export const formatting: Scene = {
  caught: t('Itálico me deixa meio tonto.'),
  async play(show) {
    const { buddy } = show
    const italic = await drop(show, '*', 58)
    buddy.feel('surprise', 700)
    buddy.reach([-34, 70], [150, 62])
    await show.tween(1900, (_, time) => {
      buddy.to.slant = 1 + Math.sin(time * 16) * 0.13
      buddy.wake()
    })
    buddy.reach()
    buddy.to.slant = 0
    italic.lift()
    await show.wait(620)

    const bold = await drop(show, '**', 54)
    buddy.to.bold = 1
    buddy.feel('surprise', 600)
    await show.wait(900)
    buddy.look(50, 160)
    for (let i = 0; i < 4; i++) {
      // apalpa a barriga nova
      if (i % 2) buddy.reach([22, 100], [86, 116])
      else buddy.reach([14, 116], [78, 100])
      buddy.speed.bold += 1.4
      await show.wait(230)
    }
    buddy.reach()
    buddy.smile(1100)
    buddy.hop(0.7)
    await show.wait(520)
    bold.marks.forEach((prop) => show.aside(prop.toss([prop.x, prop.y], 380, 26)))
    await show.wait(900)
    buddy.to.bold = 0
    bold.lift()
    await show.wait(600)

    const { face } = buddy
    const code = await drop(show, '`', 74)
    buddy.show(face === 'code' ? 'visual' : 'code')
    buddy.gaze(0, 0)
    await show.wait(1900)
    buddy.show(face)
    code.lift()
    await show.wait(800)

    const strike = await drop(show, '~~', 46)
    const line = show.prop('<rect class="ink" y="-4" width="132" height="8" rx="4"/>').put({ x: -16, y: 76, scaleX: 0 })
    buddy.look(-60, 76)
    await line.move({ scaleX: 1 }, 520)
    buddy.feel('sad')
    buddy.to.flat = 0.14
    await show.wait(1100)
    buddy.feel('effort')
    buddy.reach([4, 76], [96, 76])
    await show.wait(420)
    await show.tween(520, (_, time) => {
      line.put({ y: 76 + Math.sin(time * 40) * 2 })
      buddy.reach([4, line.y], [96, line.y])
    })
    buddy.reach()
    line.throwAway([-120, FLOOR + 90], 620, 90, -220)
    buddy.to.flat = 0
    buddy.feel('calm')
    buddy.smile(1300)
    buddy.hop(0.8)
    strike.lift()
    await show.wait(1300)
  },
}
