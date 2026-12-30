import { t } from '@/config/i18n'
import { FLOOR, mix } from '../../domain/shapes'
import { settling, steady, type Prop, type Scene } from '../stage'

const LETTERS = [...'#SOS']
const BOAT = '<path d="M-52-14h104L34 12h-68z"/><path d="M-22-14 0-50 22-14z"/><path class="shade" d="M0-50 22-14H0z"/>'

/** ele escreve # SOS, e o barco sempre passa quando ele não está olhando */
export const boat: Scene = {
  caught: t('Tinha um barco aqui agora mesmo!'),
  async play(show) {
    const { buddy } = show
    const letters: Prop[] = []
    for (const [i, character] of LETTERS.entries()) {
      const x = -118 + i * 44
      // ele fica à direita da letra que está pondo de pé
      await show.walk(x + 32, i ? 420 : undefined)
      const letter = show.text(character, x, FLOOR - 1, { size: 56 }).put({ scaleY: 0 })
      buddy.look(x, 160)
      buddy.reach([x + 16, 112])
      await letter.move({ scaleY: 1 }, 260, settling)
      letters.push(letter)
      buddy.reach()
      await show.wait(140)
    }
    buddy.smile(1500)
    buddy.look(-90, 130)

    const sea = show.text('~ '.repeat(17), 20, 96, { size: 26, tone: 'soft', isBehind: true }).put({ opacity: 0 })
    show.aside(sea.move({ opacity: 0.5 }, 700))
    const ship = show.prop(BOAT, { isBehind: true, name: 'boat' }).put({ x: 420, y: 70 })
    const sailing = show.tween(
      9000,
      (part) =>
        ship.put({
          x: mix(420, -400, part),
          y: 70 + Math.sin(part * 40) * 2.5,
          turn: Math.sin(part * 34) * 3,
          opacity: Math.min(1, part * 12, (1 - part) * 12),
        }),
      steady,
    )
    show.aside(sailing)
    await show.wait(1900)
    // arruma uma letra, bem na hora
    buddy.look(letters[3].x, 140)
    buddy.reach([letters[3].x + 14, 118])
    await show.tween(900, (_, time) => letters[3].put({ turn: Math.sin(time * 12) * 7 * (1 - time) }))
    buddy.reach()
    await show.wait(700)
    buddy.smile(1200)
    await show.wait(1700)
    buddy.look(letters[2].x, 150)
    await show.wait(1500)

    buddy.gaze(-1, -0.2)
    buddy.feel('surprise')
    show.shout('!!', 1000)
    buddy.hop()
    for (let i = 0; i < 7; i++) {
      const [left, right] = i % 2 ? [-30, 100] : [0, 128]
      buddy.reach([left + buddy.x, -34], [right + buddy.x, -34])
      buddy.hop(0.7)
      await show.wait(230)
    }
    await sailing
    sea.leave(600)
    buddy.reach()
    buddy.feel('sad')
    await show.wait(1000)
    buddy.look(letters[3].x, 150)
    letters[3].throwAway([-240, FLOOR + 60], 700, 70, -400)
    show.thud(0.6)
    await show.wait(1100)
    letters.forEach((letter) => letter.leave(600))
    buddy.feel('calm')
    await show.walk(0)
  },
}
