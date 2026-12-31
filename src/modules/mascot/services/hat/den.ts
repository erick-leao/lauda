// O chapéu com alguém dentro: pula, treme, brilha, e o coelho espia e acompanha o mouse. É o que ele faz sozinho; a
// história é contada em busking.ts.
import { clamp } from '@/utils/text'
import { FLOOR, mix } from '../../domain/shapes'
import type { Point, SignSpot } from '../../types/mascot.types'
import type { Prop, Show } from '../stage'

/** no chão, o chapéu é maior do que na cabeça */
export const SIZE = 1.3
/** quanto o coelho sobe para sair */
const HEIGHT = 82
/** o quanto dele está de fora */
export const HIDDEN = 0
export const EARS = 0.44
export const EYES = 0.88
export const OUT = 1.2
/** com o mouse a essa distância, ele se esconde */
const NEAR = 95

const ear = (x: number) =>
  `<g class="ear"><ellipse cx="${x}" cy="-55" rx="7.5" ry="22"/><ellipse class="pink" cx="${x}" cy="-54" rx="3" ry="14"/></g>`
const cheek = (x: number) => `<ellipse class="pink" cx="${x}" cy="-11" rx="4" ry="2.6"/>`
const DRAWING = `<defs>
    <clipPath id="hat-mouth"><path d="M-90-260H90V-4H27A27 5 0 0 1-27-4H-90z"/></clipPath>
    <radialGradient id="hat-light"><stop stop-color="#ffc83d" stop-opacity=".75"/><stop offset="1" stop-color="#ffc83d" stop-opacity="0"/></radialGradient>
  </defs>
  <circle class="hat-glow" cy="-14" r="62" fill="url(#hat-light)"/>
  <path class="hat-felt" d="M-26-4l5 30q21 7 42 0l5-30z"/>
  <path class="hat-band" d="M-24.5 6l1.7 9q23 7 45.6 0l1.7-9q-24 6-49 0z"/>
  <ellipse class="hat-felt hat-brim" cy="-4" rx="42" ry="8.5"/><ellipse class="hat-inside" cy="-4" rx="27" ry="5"/>
  <g clip-path="url(#hat-mouth)"><g class="rabbit">${ear(-10)}${ear(10)}
    <path d="M-19 26V6q-6-10-4-22 2-20 23-20t23 20q2 12-4 22v20z"/>${cheek(-14.5)}${cheek(14.5)}
    <text class="rabbit-face" y="-12" font-size="21" text-anchor="middle">•.•</text>
  </g></g>
  <g class="rabbit paw"><circle cx="23" cy="-26" r="6.5"/></g>`

/** só as orelhas, para furar o alto do chapéu */
export const LONE_EARS = `<g class="rabbit" transform="translate(0 32)">
  <g transform="rotate(-9 -8 -34)">${ear(-8)}</g><g transform="rotate(9 8 -34)">${ear(8)}</g></g>`

export class Den {
  readonly prop: Prop
  readonly floor = FLOOR - 29 * SIZE
  /** para onde o coelho vai */
  target = HIDDEN
  shake = 0
  glow = 0
  isShy = true
  isNear = false

  private rise = { at: 0, speed: 0 }
  private jump = { at: 0, speed: 0 }
  private light = 0
  private swell = 0
  private eyes = { x: 0, y: 0 }
  private isLoose = false
  private rabbit: SVGElement
  private face: SVGElement
  private ears: SVGElement[]
  private halo: SVGElement
  private paw: SVGElement

  constructor(
    private show: Show,
    readonly x: number,
    /** o mouse, nas medidas do desenho */
    private mouse: () => Point,
  ) {
    this.prop = show.prop(DRAWING)
    const one = (selector: string) => this.prop.node.querySelector<SVGElement>(selector)!
    this.rabbit = one('.rabbit')
    this.face = one('.rabbit-face')
    this.halo = one('.hat-glow')
    this.paw = one('.paw')
    this.ears = [...this.prop.node.querySelectorAll<SVGElement>('.ear')]
    this.halo.style.opacity = '0'
    this.raisePaw(false)
    this.draw()
  }

  /** no chão, ele passa a se mexer sozinho */
  letLoose() {
    this.isLoose = true
    let before = performance.now()
    const live = this.show.tween(180_000, () => {
      const now = performance.now()
      const time = Math.min((now - before) / 1000, 0.04)
      before = now
      if (this.isLoose) this.advance(time, now / 1000)
    })
    this.show.aside(live)
  }

  /** alguém pega o chapéu: o coelho some lá dentro */
  hold() {
    this.isLoose = false
    this.target = this.rise.at = HIDDEN
    this.halo.style.opacity = '0'
    this.draw()
  }

  /** o rosto dele é feito de letras */
  look(face: string) {
    this.face.textContent = face
  }

  /** a pata que segura a placa */
  raisePaw(isRaised: boolean) {
    this.paw.style.visibility = isRaised ? '' : 'hidden'
  }

  hop(force = 1) {
    if (this.jump.at === 0) this.jump.speed = -330 * force
    this.shake = Math.max(this.shake, 5 * force)
  }

  /** sinais que escapam do chapéu */
  sparkle(signs = '**·*+*') {
    ;[...signs].forEach((sign, i) => {
      const side = signs.length > 1 ? (i / (signs.length - 1)) * 2 - 1 : 0
      const spark = this.show.text(sign, this.x + side * 14, this.floor - 8, { size: 26 + (i % 3) * 8, tone: 'gold' })
      const to: Point = [this.x + side * (52 + (i % 3) * 16), this.floor - 44 - (i % 2) * 26]
      const flight = this.show.wait(i * 70).then(() => spark.toss(to, 720, 34, side * 200))
      this.show.aside(flight.then(() => spark.leave(180)))
    })
  }

  /** onde o coelho está na janela, para a placa */
  get spot(): SignSpot {
    const { left, width, top } = this.prop.node.querySelector('.hat-brim')!.getBoundingClientRect()
    return { x: left + width / 2, y: top, unit: width / 84 }
  }

  private advance(time: number, now: number) {
    const [mouseX, mouseY] = this.mouse()
    const deltaX = mouseX - this.x
    const deltaY = mouseY - (this.floor - 20)
    const distance = Math.max(Math.hypot(deltaX, deltaY), 1)
    const wasNear = this.isNear
    this.isNear = distance < NEAR
    if (this.isNear && !wasNear && this.isShy) this.hop(0.45)

    const { rise, jump, eyes } = this
    const target = this.isNear && this.isShy ? HIDDEN : this.target
    rise.speed += ((target - rise.at) * 260 - rise.speed * 21) * time
    rise.at += rise.speed * time
    jump.speed += 1500 * time
    jump.at = Math.min(0, jump.at + jump.speed * time)
    if (jump.at === 0) {
      if (jump.speed > 120) this.shake = Math.max(this.shake, jump.speed / 40)
      jump.speed = 0
    }
    const follow = (rate: number) => Math.min(1, time * rate)
    this.shake *= Math.exp(-3.6 * time)
    this.swell = mix(this.swell, this.isNear ? 1 : 0, follow(12))
    this.light = mix(this.light, this.isNear ? 1 : this.glow, follow(5))
    this.halo.style.opacity = (this.light * (0.72 + Math.sin(now * 4) * 0.28)).toFixed(2)
    const pull = Math.min(1, 160 / distance)
    eyes.x = mix(eyes.x, (deltaX / distance) * 4 * pull, follow(9))
    eyes.y = mix(eyes.y, (deltaY / distance) * 2 * pull, follow(9))
    this.draw()

    const stretch = jump.at < 0 ? 0.05 : -Math.min(this.shake, 9) * 0.006
    const size = SIZE * (1 + this.swell * 0.09)
    this.prop.put({
      x: this.x,
      y: FLOOR - 29 * size + jump.at,
      turn: Math.sin(now * 34) * this.shake + (this.isNear ? clamp(deltaX * 0.08, -7, 7) : 0),
      scaleX: size * (1 - stretch),
      scaleY: size * (1 + stretch),
    })
  }

  private draw() {
    const { at, speed } = this.rise
    const { x, y } = this.eyes
    this.rabbit.style.visibility = at < 0.03 ? 'hidden' : ''
    // as orelhas se abrem quando ele desce e se juntam quando ele sobe
    this.ears.forEach((ear, i) => {
      const side = i ? 1 : -1
      const angle = side * clamp(8 - speed * 5 - this.jump.speed * 0.03, -3, 26) + x
      ear.setAttribute('transform', `rotate(${angle.toFixed(1)} ${side * 8} -34)`)
    })
    // a boca do chapéu é estreita
    const wide = 0.86 + 0.14 * clamp(at / 0.6, 0, 1)
    const depth = (1 - at) * HEIGHT
    this.rabbit.setAttribute('transform', `translate(${x.toFixed(2)} ${depth.toFixed(2)}) scale(${wide.toFixed(3)} 1)`)
    this.face.setAttribute('transform', `translate(${(x * 0.7).toFixed(2)} ${y.toFixed(2)})`)
  }
}
