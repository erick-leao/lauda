// O palco das cenas do Laudinho: situações curtas, no espírito do Johnny Castaway, feitas com os sinais do Markdown.
// Uma cena é um roteiro que espera cada passo; quando alguém volta a usar o Lauda, ela para em qualquer ponto.
// As medidas são as do desenho dele: ele ocupa de 0 a 100, o chão fica em FLOOR e o palco vai de -110 a 220.
import { clamp } from '@/utils/text'
import { mix, round } from '../domain/shapes'
import type { Point } from '../types/mascot.types'
import type { Character } from './character'

/** o que a pessoa faz perto dele: mexer o mouse, clicar, ou qualquer outra coisa, como escrever */
export type Gesture = 'move' | 'click' | 'use'

export interface Scene {
  /** o que ele diz se alguém volta no meio dela */
  caught?: string
  /** os gestos que não param a cena */
  endures?: Gesture[]
  play: (show: Show) => Promise<void>
}

/** o jeito como um movimento começa e acaba */
export type Pace = (part: number) => number
export const steady: Pace = (t) => t
export const smooth: Pace = (t) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2)
export const falling: Pace = (t) => t * t
export const settling: Pace = (t) => 1 - (1 - t) ** 3

const STOPPED = Symbol('a cena parou')
const NAMESPACE = 'http://www.w3.org/2000/svg'

interface Place {
  x: number
  y: number
  turn: number
  scaleX: number
  scaleY: number
  opacity: number
}

interface TextOptions {
  size: number
  tone?: 'soft' | 'heart' | 'gold'
  anchor?: 'start' | 'middle'
  isBehind?: boolean
}

/** uma coisa que aparece numa cena */
export class Prop implements Place {
  x = 0
  y = 0
  turn = 0
  scaleX = 1
  scaleY = 1
  opacity = 1
  private isGone = false

  constructor(
    private show: Show,
    readonly node: SVGElement,
  ) {}

  put(place: Partial<Place>) {
    Object.assign(this, place)
    const { x, y, turn, scaleX, scaleY, opacity } = this
    this.node.setAttribute(
      'transform',
      `translate(${round(x)} ${round(y)}) rotate(${round(turn)}) scale(${round(scaleX)} ${round(scaleY)})`,
    )
    this.node.style.opacity = String(opacity)
    return this
  }

  write(text: string) {
    this.node.textContent = text
    return this
  }

  move(place: Partial<Place>, duration: number, pace?: Pace) {
    const names = Object.keys(place) as (keyof Place)[]
    const from = Object.fromEntries(names.map((name) => [name, this[name]]))
    return this.show.tween(
      duration,
      (part) => this.put(Object.fromEntries(names.map((name) => [name, mix(from[name], place[name]!, part)]))),
      pace,
    )
  }

  /** voa em arco até um ponto */
  toss([x, y]: Point, duration: number, height: number, spin = 0) {
    const from = { x: this.x, y: this.y, turn: this.turn }
    return this.show.tween(
      duration,
      (t) =>
        this.put({
          x: mix(from.x, x, t),
          y: mix(from.y, y, t) - height * 4 * t * (1 - t),
          turn: from.turn + spin * t,
        }),
      steady,
    )
  }

  /** voa para longe, enquanto a cena segue */
  throwAway(to: Point, duration: number, height: number, spin = 0) {
    this.show.aside(this.toss(to, duration, height, spin).then(() => this.leave(80)))
  }

  /** dá para clicar nela, num retângulo em volta do ponto dela. Devolve o que desfaz isso */
  onClick(label: string, [x, y, width, height]: [number, number, number, number], run: () => void) {
    const area = document.createElementNS(NAMESPACE, 'rect')
    for (const [name, value] of Object.entries({ x, y, width, height })) area.setAttribute(name, String(value))
    area.setAttribute('class', 'area')
    const title = document.createElementNS(NAMESPACE, 'title')
    title.textContent = label
    this.node.append(area, title)
    this.node.classList.add('is-clickable')
    // o clique é da coisa, e não de quem pega o Laudinho pela mão
    area.addEventListener('pointerdown', (e) => e.stopPropagation())
    area.addEventListener('click', run)
    return () => {
      area.remove()
      title.remove()
      this.node.classList.remove('is-clickable')
    }
  }

  leave(duration = 220) {
    if (this.isGone) return
    this.isGone = true
    this.node.style.transition = `opacity ${duration}ms`
    this.node.style.opacity = '0'
    setTimeout(() => this.node.remove(), duration + 30)
  }
}

/** uma cena em andamento, com o que ela pode fazer */
export class Show {
  private stops = new Set<(reason: symbol) => void>()
  private props: Prop[] = []

  constructor(readonly buddy: Character) {}

  /** o alto da cabeça dele */
  get top() {
    return this.buddy.skin.top
  }

  wait(duration: number) {
    return new Promise<void>((resolve, reject) => {
      const stop = (reason: symbol) => {
        clearTimeout(timer)
        reject(reason)
      }
      const timer = setTimeout(() => {
        this.stops.delete(stop)
        resolve()
      }, duration)
      this.stops.add(stop)
    })
  }

  /** muda algo aos poucos; run recebe a parte do movimento e a parte do tempo, de 0 a 1 */
  tween(duration: number, run: (part: number, time: number) => void, pace: Pace = smooth) {
    return new Promise<void>((resolve, reject) => {
      const start = performance.now()
      let frame = 0
      const stop = (reason: symbol) => {
        cancelAnimationFrame(frame)
        reject(reason)
      }
      const step = (now: number) => {
        const time = clamp((now - start) / duration, 0, 1)
        run(pace(time), time)
        if (time < 1) frame = requestAnimationFrame(step)
        else {
          this.stops.delete(stop)
          resolve()
        }
      }
      this.stops.add(stop)
      frame = requestAnimationFrame(step)
    })
  }

  /** algo que acontece ao lado, sem segurar a cena */
  aside(task: Promise<unknown>) {
    task.catch(ignoreStop)
  }

  /** o que fica atrás dele também fica atrás do chão */
  prop(markup: string, { isBehind = false, name = '' } = {}) {
    const node = document.createElementNS(NAMESPACE, 'g')
    node.innerHTML = markup
    node.setAttribute('class', name)
    return this.add(node, isBehind)
  }

  /** um texto; o ponto dele é o meio da linha de base */
  text(content: string, x: number, y: number, { size, tone, anchor = 'middle', isBehind = false }: TextOptions) {
    const node = document.createElementNS(NAMESPACE, 'text')
    node.setAttribute('font-size', String(size))
    node.setAttribute('text-anchor', anchor)
    node.setAttribute('class', tone ?? '')
    return this.add(node, isBehind).write(content).put({ x, y })
  }

  private add(node: SVGElement, isBehind: boolean) {
    ;(isBehind ? this.buddy.stageBehind : this.buddy.stageFront).append(node)
    const prop = new Prop(this, node)
    this.props.push(prop)
    return prop
  }

  walk(to: number, duration = Math.abs(to - this.buddy.x) * 14 + 120) {
    const { buddy } = this
    const { x: from, stride } = buddy
    buddy.gaze(Math.sign(to - from) * 0.8, 0.1)
    return this.tween(duration, (part, time) => {
      buddy.x = mix(from, to, part)
      buddy.stride = stride + (Math.abs(to - from) / 13) * part
      buddy.isWalking = time < 1
      buddy.wake()
    })
  }

  /** um sinal que pula em cima da cabeça */
  shout(mark = '!', duration = 650) {
    const y = this.top - 10
    const sign = this.text(mark, 50 + this.buddy.x, y, { size: 38 }).put({ scaleX: 0, scaleY: 0 })
    this.aside(sign.move({ scaleX: 1, scaleY: 1, y: y - 6 }, 260, settling))
    this.aside(this.wait(duration).then(() => sign.leave()))
  }

  /** uma nota de música que sobe e só some no fim */
  music(sign: string, [x, y]: Point, [toX, toY]: Point, size = 44) {
    const note = this.text(sign, x, y, { size }).put({ scaleX: 0.4, scaleY: 0.4 })
    const rise = this.tween(1300, (part, time) => {
      const scale = Math.min(1, 0.4 + time * 3)
      note.put({
        x: mix(x, toX, part) + Math.sin(time * 9) * 4,
        y: mix(y, toY, part),
        turn: Math.sin(time * 7) * 12,
        scaleX: scale,
        scaleY: scale,
        opacity: Math.min(1, (1 - time) * 3),
      })
    })
    this.aside(rise.then(() => note.leave(10)))
  }

  /** espera até valer, ou até o tempo acabar */
  async until(isTrue: () => boolean, longest: number) {
    for (let time = 0; time < longest && !isTrue(); time += 60) await this.wait(60)
  }

  /** o chão treme com algo que caiu */
  thud(force = 1) {
    this.buddy.hop(0.55 * force)
    this.buddy.speed.bend += 2 * force
  }

  /** segura uma coisa com as duas mãos */
  carry({ x, y }: Prop, halfWidth: number, height = -8) {
    this.buddy.reach([x - halfWidth, y + height], [x + halfWidth, y + height])
  }

  /** tira tudo de cena e devolve o Laudinho como estava */
  end() {
    this.props.forEach((prop) => prop.leave())
    const stops = [...this.stops]
    this.stops.clear()
    stops.forEach((stop) => stop(STOPPED))
  }
}

function ignoreStop(reason: unknown) {
  if (reason !== STOPPED) throw reason
}

export class Stage {
  private show: Show | null = null

  constructor(private buddy: Character) {}

  get isPlaying() {
    return !!this.show
  }

  /** diz se a cena chegou ao fim */
  async play(scene: Scene) {
    this.stop()
    const show = (this.show = new Show(this.buddy))
    const { face } = this.buddy
    try {
      await scene.play(show)
    } catch (reason) {
      ignoreStop(reason)
    }
    const isFinished = this.show === show
    if (isFinished) this.show = null
    show.end()
    this.buddy.show(face)
    this.buddy.comeBack()
    return isFinished
  }

  stop() {
    const { show } = this
    this.show = null
    show?.end()
  }
}
