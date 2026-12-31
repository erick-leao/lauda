// O Laudinho toca na rua, e o chapéu dele não está vazio: um coelho espia lá de dentro. Quem fica curioso e clica o
// conhece, e só a placa que ele segura leva à página de apoio. Ninguém é levado a ela por um clique de curiosidade.
import { t } from '@/config/i18n'
import { mix } from '../../domain/shapes'
import type { Point, SignKind, SignSpot } from '../../types/mascot.types'
import { falling, steady, type Scene, type Show } from '../stage'
import { Den, EARS, EYES, HIDDEN, LONE_EARS, OUT, SIZE } from './den'

/** o que a cena precisa de quem a mostra */
export interface HatHost {
  /** o mouse, nas medidas do desenho */
  mouse: () => Point
  /** até onde há lugar à direita dele, nas medidas do desenho */
  room: () => number
  openSign: (kind: SignKind, spot: SignSpot) => void
  closeSign: () => void
  /** o que a pessoa respondeu à placa; com o mouse nela, ainda está lendo */
  reply: () => { answer: 'yes' | 'no' | null; isReading: boolean }
  /** a pessoa já viu que há algo no chapéu */
  onNoticed: () => void
}

/** as notas; o # do título também é o sustenido */
const NOTES = ['♪', '♫', '#', '♩', 'b', '♬']
/** onde fica o chapéu, e a que distância dele o Laudinho toca */
const PLACE = 156
const APART = 202
const placeFor = (host: HatHost) => Math.min(PLACE, host.room() - 56)

/** quem espera a placa ser lida para de esperar sozinho */
const PATIENCE = { invite: 14_000, thanks: 6500 }
const LAST_LOOK = 2500

export const busking = (host: HatHost): Scene => ({
  endures: ['move', 'click'],
  async play(show) {
    const { buddy } = show
    const place = placeFor(host)
    await show.walk(place - APART)
    const den = await putHatDown(show, host, place)
    let isCurious = false
    const stopClicks = den.prop.onClick(t('O que tem aqui dentro?'), [-46, -62, 92, 94], () => (isCurious = true))
    const pause = (time: number) => show.until(() => isCurious, time)

    const sharp = show.text('#', 50 + buddy.x, 190, { size: 92 }).put({ turn: 12, opacity: 0 })
    const strings: Point = [sharp.x - 24, 80]
    const hold = (strum: number) => buddy.reach(strings, [sharp.x + 16 + strum * 8, sharp.y - 24 + strum * 16])
    await sharp.move({ y: 132, opacity: 1 }, 320)
    hold(0)
    let count = 0
    /** toca até acabar ou até alguém clicar no chapéu */
    async function play(beats: number, onBeat = (_: number) => {}) {
      for (let beat = 0; beat < beats && !isCurious; beat++, count++) {
        onBeat(beat)
        const side = count % 2 ? 1 : -1
        const from = 50 + buddy.x + side * 46
        show.music(NOTES[count % NOTES.length], [from, 34], [from + side * 26, -56])
        await show.tween(390, (_, time) => {
          const swing = Math.sin(time * Math.PI) * side
          buddy.to.slant = swing * 0.1
          sharp.put({ x: 50 + buddy.x + swing * 5, turn: 12 + swing * 5 })
          hold(Math.sin(time * Math.PI * 2))
          buddy.wake()
        })
      }
      buddy.to.slant = 0
    }

    const mark = questionMark(show, den)
    /** o chapéu se mexe sozinho */
    async function stir() {
      buddy.smile(1500)
      await play(3)
      if (isCurious) return
      host.onNoticed()
      den.hop(0.7)
      await pause(260)
      buddy.look(place, 120)
      buddy.feel('surprise', 800)
      await pause(700)
      den.hop(1)
      buddy.hop(0.6)
      await pause(700)
    }
    /** duas orelhas, dois olhos, e some */
    async function peek() {
      den.target = EARS
      await pause(900)
      den.target = EYES
      buddy.gaze(0, 0)
      await pause(700)
      den.look('-.-')
      await pause(140)
      den.look('•.•')
      await pause(700)
      buddy.look(place, 90)
      await pause(260)
      if (isCurious) return
      den.target = HIDDEN
      den.hop(0.8)
      den.sparkle()
      den.glow = 0.8
      mark.isShown = true
      show.shout('?!', 900)
      buddy.feel('surprise', 700)
      await pause(900)
    }
    /** o chapéu dança com a música, e ele aponta para lá e olha para quem está na tela */
    async function invite(target: number) {
      buddy.gaze(0, 0)
      buddy.smile(1800)
      den.target = target
      await play(6, (beat) => den.hop(beat % 2 ? 0.35 : 0.5))
      if (isCurious) return
      den.target = HIDDEN
      den.sparkle()
      den.hop(1.15)
      buddy.look(place, 110)
      buddy.reach(strings, [place - 52, den.floor + 2])
      await pause(650)
      buddy.gaze(0, 0)
      buddy.blink()
      await pause(1000)
      hold(0)
    }

    for (const step of [stir, peek, () => invite(EARS), () => invite(EYES), () => invite(EARS)]) {
      await step()
      if (isCurious) break
    }
    mark.isShown = false
    stopClicks()
    show.aside(sharp.move({ y: 200, opacity: 0 }, 260, falling))
    if (isCurious && (await meetRabbit(show, den, host)) === 'yes') return
    await putHatOn(show, den)
  },
})

/** de volta do navegador. O Lauda não tem como saber se a pessoa apoiou, e a placa diz isso */
export const thanking = (host: HatHost): Scene => ({
  endures: ['move', 'click'],
  async play(show) {
    const { buddy, top } = show
    const place = placeFor(host)
    await show.walk(place - APART)
    const den = new Den(show, place, host.mouse)
    den.isShy = false
    den.prop.put({ x: place, y: den.floor, scaleX: SIZE, scaleY: SIZE })
    den.letLoose()
    den.hop(0.8)
    den.look('^.^')
    den.target = OUT
    buddy.gaze(0.6, 0)
    buddy.cheer()

    const carrot = show.prop(CARROT).put({ x: place + 120, y: -40, turn: 60 })
    await carrot.toss([place + 44, den.floor - 40], 520, 40, -80)
    for (let bite = 1; bite <= 3; bite++) {
      den.look('•o•')
      await show.wait(170)
      den.look('•-•')
      den.shake = 2.4
      carrot.put({ scaleX: 1 - bite * 0.3, scaleY: 1 - bite * 0.16, x: place + 44 - bite * 5 })
      const crunch = show
        .text(t('nhac'), place + 70, den.floor - 60 - bite * 10, { size: 24 })
        .put({ turn: 14 - bite * 9 })
      show.aside(crunch.move({ y: crunch.y - 26 }, 420).then(() => crunch.leave(160)))
      await show.wait(300)
    }
    carrot.leave(100)
    den.look('^.^')
    for (let i = 0; i < 4; i++) {
      const heart = show.text('<3', 50 + buddy.x + (i - 1.5) * 22, top, { size: 26 + (i % 2) * 8, tone: 'heart' })
      heart.put({ turn: -90, scaleX: 0.4, scaleY: 0.4 })
      show.aside(heart.move({ y: top - 60, scaleX: 1, scaleY: 1 }, 900).then(() => heart.leave(300)))
    }
    await askWithSign(show, den, host, 'thanks')
    await putHatOn(show, den)
  },
})

const CARROT = `<path class="carrot-leaf" d="M22-3q9-11 17-10M23 0q12-2 19 4M22 3q8 8 15 13"/>
  <path class="carrot" d="M-26 1Q-4-13 18-10Q28-7 26 2Q22 11 12 10Q-8 9-26 1z"/>
  <path class="carrot-line" d="M2-9l2 7M14-9l1 6M-6 7l2-5M9 9l1-5"/>`

/** tira o chapéu da cabeça e o deixa no chão, de boca para cima */
async function putHatDown(show: Show, host: HatHost, place: number) {
  const { buddy } = show
  const den = new Den(show, place, host.mouse)
  const { prop: hat, floor } = den
  const head = { x: 50 + buddy.x, y: show.top + 8 }
  hat.put({ ...head, turn: 180, scaleX: 1, scaleY: 0 })
  await hat.move({ scaleY: 1 }, 220)
  await show.wait(320)
  buddy.reach(null, [70 + buddy.x, show.top])
  await show.wait(200)
  await show.tween(520, (part) => {
    const size = mix(1, SIZE, part)
    hat.put({
      x: mix(head.x, place, part),
      y: mix(head.y, floor, part) - Math.sin(part * Math.PI) * 24,
      turn: 180 * (1 - part),
      scaleX: size,
      scaleY: size,
    })
    buddy.reach(null, part < 0.6 ? [hat.x - 26, hat.y] : null)
  })
  den.letLoose()
  den.shake = 4
  return den
}

/** o sinal de que há algo ali, que pula em cima do chapéu quando o coelho não está de fora */
function questionMark(show: Show, den: Den) {
  const mark = { isShown: false }
  const sign = show.text('?', den.x, 0, { size: 60, tone: 'gold' }).put({ scaleX: 0, scaleY: 0 })
  const live = show.tween(180_000, () => {
    const isShown = mark.isShown && (den.isNear || den.target === HIDDEN)
    const size = mix(sign.scaleX, isShown ? 1 : 0, 0.16)
    const swing = Math.sin((performance.now() / 1000) * 3.4)
    sign.put({ y: den.floor - 26 - Math.abs(swing) * 14, turn: swing * 7, scaleX: size, scaleY: size })
  })
  show.aside(live)
  return mark
}

async function meetRabbit(show: Show, den: Den, host: HatHost) {
  const { buddy } = show
  den.isShy = false
  den.target = HIDDEN
  buddy.look(den.x, 110)
  buddy.feel('surprise', 900)
  buddy.reach([20 + buddy.x, 74], [80 + buddy.x, 74])
  for (let i = 0; i < 6; i++) {
    den.shake = 5 + i * 1.6
    await show.wait(105)
  }
  den.look('•o•')
  den.hop(1.2)
  den.target = OUT
  den.sparkle('#*>`+-*#_')
  buddy.reach()
  buddy.hop(1.1)
  await show.wait(420)
  den.look('•.•')
  buddy.smile(6000)
  buddy.gaze(0.5, -0.1)
  const blink = async () => {
    await show.wait(1500)
    den.look('-.-')
    await show.wait(150)
    den.look('^.^')
  }
  show.aside(blink())
  const answer = await askWithSign(show, den, host, 'invite')
  den.look(answer === 'yes' ? '^o^' : '^.^')
  den.hop(answer === 'yes' ? 0.8 : 0.5)
  await show.wait(500)
  return answer
}

async function askWithSign(show: Show, den: Den, host: HatHost, kind: SignKind) {
  host.openSign(kind, den.spot)
  den.raisePaw(true)
  try {
    const longest = PATIENCE[kind]
    for (let time = 0; time < longest && !host.reply().answer; time += 60) {
      await show.wait(60)
      // no agradecimento não há o que clicar, e o mouse pode ter ficado ali desde o convite
      if (kind === 'invite' && host.reply().isReading) time = Math.min(time, longest - LAST_LOOK)
    }
    return host.reply().answer ?? 'no'
  } finally {
    den.raisePaw(false)
    host.closeSign()
  }
}

/** o chapéu volta para a cabeça com o coelho dentro, e as orelhas furam o alto dele */
async function putHatOn(show: Show, den: Den) {
  const { buddy } = show
  const { prop: hat } = den
  den.isShy = false
  den.glow = 0
  den.target = HIDDEN
  buddy.reach()
  buddy.gaze(0.5, 0.2)
  await show.wait(450)
  den.hold()
  const from = { x: hat.x, y: hat.y }
  // entre as orelhas do Bichinho, o chapéu desce mais
  const head = { x: 50 + buddy.x, y: show.top + (buddy.skin.version === 'creature' ? 20 : 8) }
  await show.tween(
    560,
    (part) => {
      const size = mix(SIZE, 1, part)
      hat.put({
        x: mix(from.x, head.x, part),
        y: mix(from.y, head.y, part) - Math.sin(part * Math.PI) * 34,
        turn: -180 * part,
        scaleX: size,
        scaleY: size,
      })
      buddy.reach(null, [hat.x + 26, hat.y])
    },
    steady,
  )
  buddy.reach()
  show.thud(0.4)
  await show.wait(450)
  const ears = show.prop(LONE_EARS).put({ x: head.x, y: head.y + 6 })
  hat.node.before(ears.node)
  await ears.move({ y: head.y - 24 }, 160)
  buddy.gaze(0, -1)
  buddy.feel('surprise', 700)
  await show.wait(900)
  buddy.gaze(0, 0)
  buddy.smile(1500)
  await show.wait(900)
  await ears.move({ y: head.y + 6 }, 130)
  ears.leave(10)
  await show.wait(200)
  await hat.move({ scaleY: 0 }, 180)
  hat.leave(10)
  await show.walk(0)
}
