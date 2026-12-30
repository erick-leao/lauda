import { t } from '@/config/i18n'
import { FLOOR, mix } from '../../domain/shapes'
import { falling, smooth, type Prop, type Scene } from '../stage'

const CENTER = 178
const ROWS = ['|---|---|', '|_|_|_|', '|_|_|', '|_|']
const HEIGHT = 26

/** ele ergue um castelo com pedaços de tabela, e uma onda de ~~~ leva tudo */
export const castle: Scene = {
  caught: t('Meu castelo tinha três colunas e vista para o mar.'),
  async play(show) {
    const { buddy } = show
    await show.walk(20)
    const walls: Prop[] = []
    for (const [i, row] of ROWS.entries()) {
      const y = FLOOR - 1 - i * HEIGHT
      const wall = show.text(row, 128, 176, { size: 30 }).put({ opacity: 0 })
      buddy.look(CENTER, y)
      await show.tween(520, (part) => {
        const lift = Math.sin(part * Math.PI) * 26
        wall.put({ x: mix(118, CENTER, part), y: mix(140, y, part) - lift, opacity: Math.min(1, part * 4) })
        buddy.reach([wall.x - 34, wall.y - 4], [wall.x + 8, wall.y - 4])
      })
      buddy.speed.squash += 2
      // bate a areia para firmar
      await show.wait(120)
      buddy.reach(null, [CENTER - 30, y - 34])
      await show.wait(130)
      buddy.reach(null, [CENTER - 30, y - 22])
      await show.wait(180)
      buddy.reach()
      walls.push(wall)
      await show.wait(160)
    }
    const flag = show.text('>', CENTER + 8, -120, { size: 34 })
    const pole = show.prop('<path class="string" d="M0 0v34"/>').put({ x: CENTER - 2, y: -120 })
    show.aside(pole.move({ y: FLOOR - 142 }, 420, falling))
    await flag.move({ y: FLOOR - 120 }, 420, falling)
    walls.push(flag, pole)
    buddy.cheer()
    await show.wait(2300)
    await show.walk(0)
    buddy.gaze(-0.8, 0)
    buddy.smile(900)
    await show.wait(700)

    // a maré sobe quando ele está de costas
    const wave = [0, 1, 2].map((i) =>
      show.text('~'.repeat(9), 420, FLOOR - 1 - i * 17, { size: 36, tone: i ? 'soft' : undefined }),
    )
    const roll = (from: number, to: number, duration: number, height: (part: number) => number) =>
      show.tween(
        duration,
        (part, time) =>
          wave.forEach((row, i) =>
            row.put({
              x: mix(from, to, part) + Math.sin(time * 9 + i) * 6,
              y: FLOOR - 1 - i * 17 * height(part),
              opacity: Math.min(1, time * 6),
            }),
          ),
        smooth,
      )
    await roll(420, 210, 1500, () => 1)
    buddy.look(CENTER, 100)
    buddy.feel('surprise')
    show.shout('!!', 800)
    // a onda volta e leva o castelo junto
    walls.forEach((wall, i) =>
      show.aside(
        show.wait(i * 60).then(() => {
          wall.throwAway([CENTER + 150 + i * 14, FLOOR + 26], 900 + i * 80, 20 + i * 12, 40 + i * 50)
        }),
      ),
    )
    await roll(210, 420, 1500, (part) => 1 - part)
    wave.forEach((row) => row.leave(300))
    buddy.feel('sad')
    await show.wait(900)
    const left = show.text('---', CENTER, FLOOR - 14, { size: 34 }).put({ opacity: 0 })
    await left.move({ opacity: 1 }, 300)
    buddy.look(CENTER, 140)
    await show.wait(1400)
    buddy.feel('calm')
    left.leave(500)
    await show.walk(0)
  },
}
