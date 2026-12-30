import { t } from '@/config/i18n'
import { FLOOR, mix } from '../../domain/shapes'
import { falling, steady, type Scene } from '../stage'
import { openSea } from './sea'

const SEA = 178
const HIDDEN = FLOOR + 130
const MERMAID = `
  <g class="mermaid-tail"><path d="M-15-2C-17 26 2 34 12 22L7 12C3 16 0 8 14-2z"/><text x="21" y="26" font-size="34" text-anchor="middle">&lt;</text></g>
  <path class="mermaid-hair" d="M-25-46C-27-74 27-74 25-44C25-26 31-14 25-4H11L-13-6C-31-8-23-28-25-46z"/>
  <path class="mermaid-skin" d="M-12-22C-15-10-15-4-15 2H15C15-4 15-10 12-22z"/>
  <circle class="mermaid-skin" cy="-42" r="20"/>
  <path class="mermaid-hair" d="M-21-46C-19-68 17-70 21-46C9-46 1-52-3-58C-7-52-13-47-21-46z"/>
  <g class="mermaid-face"><ellipse cx="-8" cy="-39" rx="3" ry="4.4"/><ellipse cx="7" cy="-39" rx="3" ry="4.4"/><path d="M-5-29q4.5 4 9 0"/></g>
  <path class="mermaid-arm" d="M-13-14C-24-14-29-20-31-28"/>`

/** uma sereia (mermaid, em inglês) sai do ~~~, e ele desenha a ligação entre os dois: [A] --> [B] */
export const mermaid: Scene = {
  caught: t('Eu juro que era uma sereia. Mermaid, com M maiúsculo.'),
  async play(show) {
    const { buddy, top } = show
    await show.walk(-46)
    const sea = openSea(show, SEA)
    buddy.look(SEA, 140)
    await sea.flow(700, (part) => sea.fill(part))
    await sea.flow(900)
    const swimmer = show.prop(MERMAID, { isBehind: true }).put({ x: SEA, y: HIDDEN, scaleX: 1.25, scaleY: 1.25 })
    const rest = FLOOR - 26
    const swim = (duration: number) =>
      sea.flow(duration, (_, time) => swimmer.put({ y: rest + Math.sin(time * duration * 0.004) * 3, turn: 0 }))
    await sea.flow(700, (part) => swimmer.put({ y: mix(HIDDEN, rest, part) }))
    show.shout()
    buddy.feel('surprise', 900)
    await swim(1100)

    // apaixonado
    buddy.smile(9000)
    const heart = async (x: number, y: number, size: number) => {
      const love = show.text('<3', x, y, { size, tone: 'heart' }).put({ turn: -90, scaleX: 0.4, scaleY: 0.4 })
      await love.move({ y: y - 60, scaleX: 1, scaleY: 1 }, 900)
      love.leave(300)
    }
    for (const [x, size] of [
      [38, 26],
      [64, 32],
      [48, 38],
    ]) {
      show.aside(heart(x + buddy.x, top + 4, size))
      buddy.hop(0.35)
      await swim(420)
    }
    const from = 50 + buddy.x
    const nodes = [show.text('[A]', from, top - 14, { size: 30 }), show.text('[B]', SEA, 24, { size: 30 })]
    nodes.forEach((node) => node.put({ scaleX: 0, scaleY: 0 }))
    for (const node of nodes) {
      show.aside(node.move({ scaleX: 1, scaleY: 1 }, 260))
      await swim(420)
    }
    const arrow = show.text('', mix(from, SEA, 0.5) + 4, (top + 10) / 2 - 6, { size: 30 })
    arrow.put({ turn: (Math.atan2(38 - top, SEA - from) * 180) / Math.PI })
    for (const part of ['-', '--', '---', '--->']) {
      arrow.write(part)
      await swim(200)
    }
    show.aside(heart(SEA, 30, 30))
    await swim(1700)

    // e ela vai embora
    buddy.feel('surprise')
    show.aside(
      show.tween(
        700,
        (part) => swimmer.put({ y: rest - 74 * 4 * part * (1 - part) + 190 * part, turn: 130 * part }),
        steady,
      ),
    )
    await sea.flow(700)
    swimmer.leave(40)
    arrow.write('-.-')
    nodes[1].throwAway([SEA + 10, FLOOR + 10], 620, 26, 160)
    buddy.feel('sad')
    await sea.flow(1300)
    arrow.throwAway([mix(from, SEA, 0.5) + 14, FLOOR + 40], 620, 14, 120)
    await sea.flow(900)
    // mas deixa um recado na água
    const last = show.text('<3', SEA, FLOOR - 6, { size: 34, tone: 'heart' }).put({ turn: -90, opacity: 0 })
    show.aside(last.move({ opacity: 1, y: 92 }, 1100))
    await sea.flow(1000)
    buddy.look(SEA, 90)
    await sea.flow(500)
    buddy.smile(1700)
    buddy.hop(0.7)
    await sea.flow(1500)
    show.aside(nodes[0].move({ y: -170, opacity: 0 }, 420, falling))
    last.leave(400)
    sea.leave()
    await show.walk(0)
  },
}
