// O desenho do Laudinho em SVG: o corpo que enverga, o rosto, as mãos e o teclado. Os números vêm de character.ts.
import { clamp } from '@/utils/text'
import { FLOOR, mix, round } from '../domain/shapes'
import type { Face, Point, Side, Skin } from '../types/mascot.types'
import type { Character, Particle } from './character'

/** o teclado que aparece embaixo: x, y e largura de cada tecla */
const KEYS = [...[14, 27, 40, 53, 66, 79].map((x) => [x, 114.5, 9]), [14, 125.5, 9], [27, 125.5, 48], [79, 125.5, 9]]
/** a linha --- em que ele pisa quando está solto */
const RULE = [-13, 32, 77]
const SIDES = [-1, 1] as const
let count = 0

/** um traço ou uma forma cheia, e o caminho dela */
type Stroke = [kind: 'line' | 'thin line' | 'fill', path: string]

const markup = (skin: Skin, clip: string) => `
  <defs><clipPath id="${clip}"><rect x="-3000" y="-3000" width="6000"/></clipPath></defs>
  <g class="rule">${RULE.map((x) => `<rect x="${x}" y="${FLOOR + 1}" width="36" height="5" rx="2.5"/>`).join('')}</g>
  <g clip-path="url(#${clip})"><g class="props"></g><g class="touch">
    <path class="leg"/><path class="leg"/><path class="foot" d="${skin.feet[0]}"/><path class="foot" d="${skin.feet[1]}"/>
    <g><g>${skin.behind}</g><g>${skin.body}</g>
      <rect class="board" x="7" y="110" width="86" height="28" rx="6"/>
      <g class="keys">${KEYS.map(([x, y, width]) => `<rect x="${x}" y="${y}" width="${width}" height="8" rx="2"/>`).join('')}</g>
      <g class="face"><path/><path/><path/><path/><circle/><circle/>${skin.cheeks}</g>
    </g>
  </g></g>
  <g class="props"></g>
  <g class="touch arms"><path/><path/></g><g class="touch hands"><circle/><circle/></g>
  <g class="props"></g>`

export class CharacterDrawing {
  /** onde ficam as coisas de uma cena */
  readonly back: Element
  readonly front: Element
  /** onde cada mão está agora */
  hands: [left: Point, right: Point] = [
    [0, 0],
    [0, 0],
  ]
  private floor: Element
  private rule: SVGElement
  private trunk: Element
  private sheet: Element
  private behind: Element
  private body: Element
  private board: SVGElement
  private keys: SVGElement
  private faceGroup: Element
  private facePaths: Element[]
  private shines: SVGElement[]
  private cheeks: SVGElement[]
  private legs: SVGElement[]
  private feet: Element[]
  private arms: SVGElement[]
  private palms: SVGElement[]
  private particles: Element

  constructor(
    readonly svg: SVGSVGElement,
    private skin: Skin,
  ) {
    const clip = `mascot-floor-${++count}`
    svg.setAttribute('viewBox', '-20 -30 140 180')
    svg.dataset.version = skin.version
    svg.innerHTML = markup(skin, clip)
    const one = <E extends Element = SVGElement>(selector: string) => svg.querySelector<E>(selector)!
    const all = (selector: string) => [...svg.querySelectorAll<SVGElement>(selector)]
    const [back, front, particles] = all('.props')
    this.back = back
    this.front = front
    this.particles = particles
    this.floor = one('clipPath rect')
    this.rule = one('.rule')
    this.trunk = one('.touch')
    this.sheet = one('.touch > g')
    ;[this.behind, this.body] = this.sheet.children
    this.board = one('.board')
    this.keys = one('.keys')
    this.faceGroup = one('.face')
    this.facePaths = all('.face path')
    this.shines = all('.face circle')
    this.cheeks = all('.face ellipse')
    this.legs = all('.leg')
    this.feet = all('.foot')
    this.arms = all('.arms path')
    this.palms = all('.hands circle')
  }

  render(character: Character) {
    const { now, x, y, hopHeight, pivot } = character
    const turn = clamp(now.turn, 0, 1)
    const face = turn < 0.5 ? character.previousFace : character.face
    /** de lado, no meio da virada, ele fica fininho */
    const width = Math.max(0.05, Math.abs(Math.cos(turn * Math.PI)))
    const rise = hopHeight + bounceOf(character)
    // pendurado ou caindo, ele não está atrás de nada
    this.floor.setAttribute('height', String((character.grasp || y ? 9000 : 3000) + FLOOR))
    this.trunk.setAttribute(
      'transform',
      `translate(${round(x)} ${round(y + now.duck - rise)}) rotate(${round(now.tilt)} ${pivot.join(' ')})`,
    )
    this.sheet.setAttribute('transform', `translate(${round(50 * (1 - width))} 0) scale(${width.toFixed(3)} 1)`)
    const rule = clamp(now.rule, 0, 1.2)
    this.rule.style.display = rule < 0.02 ? 'none' : ''
    this.rule.setAttribute('transform', `translate(${round(50 * (1 - rule))} 0) scale(${round(rule)} 1)`)

    const bend = (point: Point) => bent(character, point)
    this.skin.draw({
      face,
      wag: now.wag,
      bend,
      outline: (points) =>
        points.reduce((path, point, i) => {
          const [bentX, bentY] = bend(point)
          return `${path}${i ? 'L' : 'M'}${round(bentX)} ${round(bentY)}`
        }, '') + 'z',
      body: this.body,
      behind: this.behind,
    })
    this.renderLegs(character)
    this.renderKeys(character)
    this.renderFace(character, face)
    this.renderHands(character, width)
    if (character.particles.length || this.particles.firstChild)
      this.particles.innerHTML = character.particles.map(particleMarkup).join('')
  }

  private renderLegs(character: Character) {
    const { now, speed, stride, time } = character
    const dangle = clamp(now.legs, 0, 1.3)
    SIDES.forEach((side, i) => {
      const [hipX, hipY] = this.skin.hip(side)
      const lift = character.isWalking ? Math.max(0, Math.sin(stride + (i ? Math.PI : 0))) * 9 : 0
      // as pernas ficam um pouco para trás do balanço
      const lag = clamp(-speed.tilt / 9 - now.tilt * 0.35, -45, 45) + Math.sin(time * 7 + i * 2.4) * 9
      const swing = `rotate(${round(dangle * lag)} ${hipX} ${hipY})`
      const drop = 13 * dangle - lift
      this.feet[i].setAttribute('transform', `${swing} translate(0 ${round(drop)})`)
      this.legs[i].style.display = dangle > 0.05 || lift > 1 ? '' : 'none'
      this.legs[i].setAttribute('transform', swing)
      this.legs[i].setAttribute('d', `M${hipX} ${hipY - 4}V${round(hipY + drop + 5)}`)
    })
  }

  private renderKeys({ now, pressedKey }: Character) {
    const opacity = clamp(now.keyboard, 0, 1)
    this.keys.style.opacity = this.board.style.opacity = opacity.toFixed(2)
    const isDown = Math.max(now.tapLeft, now.tapRight) > 0.15
    if (opacity > 0.01)
      [...this.keys.children].forEach((key, i) => key.classList.toggle('on', isDown && i === pressedKey))
  }

  private renderFace(character: Character, face: Face) {
    const { gazeX, gazeY, droop, eyes } = character.now
    const { x: middleX, y: middleY, gap, reachX, reachY, mouth, split } = this.skin.face
    const x = middleX + clamp(gazeX, -1, 1) * reachX
    const y = middleY + clamp(gazeY, -1, 1) * reachY + droop * 8
    this.faceGroup.setAttribute('transform', this.faceTransform(character))

    const isCode = (side: Side) => face === 'code' || (face === 'split' && side < 0)
    const [leftEye, rightEye, lips, codeLips] = this.facePaths
    SIDES.forEach((side, i) => {
      const eyeX = x + side * (gap - Math.abs(gazeX) * 1.5)
      const [kind, path] = eyeStroke(character, { x: eyeX, y, side, isCode: isCode(side), size: this.skin.face.eye })
      const eye = i ? rightEye : leftEye
      eye.setAttribute('d', path)
      eye.setAttribute('class', isCode(side) ? `${kind} typed` : kind)
      const hasShine = !isCode(side) && kind === 'fill' && eyes > 0.6
      this.shines[i].style.display = hasShine ? '' : 'none'
      if (hasShine) this.placeShine(this.shines[i], eyeX, y, character)
      if (!this.cheeks[i]) return
      this.cheeks[i].setAttribute('cx', String(round(x + side * (gap + 12) - gazeX * 2)))
      this.cheeks[i].setAttribute('cy', String(round(y + 14)))
      this.cheeks[i].style.display = isCode(side) ? 'none' : ''
    })

    const mouthX = x - gazeX * 1.5
    const mouthY = y + mouth - gazeY * 2
    const [kind, path] = lipsStroke(character, face, mouthX, mouthY)
    lips.setAttribute('class', face === 'code' ? `${kind} typed` : kind)
    lips.setAttribute('d', path)
    // no Dividido, a metade da esquerda é um traço reto
    codeLips.setAttribute('class', 'line typed')
    const codeEnd = Math.min(mouthX, split - 1)
    codeLips.setAttribute('d', face === 'split' ? `M${round(mouthX - 9)} ${round(mouthY)}H${round(codeEnd)}` : '')
  }

  /** o rosto acompanha o corpo: vai junto, gira e achata */
  private faceTransform(character: Character) {
    const { x, y } = this.skin.face
    const { flat } = character.now
    const [baseX, baseY] = bent(character, [x, y + 7])
    const [topX] = bent(character, [x, y - 27])
    const move = `translate(${round(baseX - x)} ${round(baseY - y - 7)})`
    const turn = `rotate(${round(((topX - baseX) / 34) * 32)} ${x} ${y + 7})`
    const flatten = `translate(0 ${round((y + 7) * flat * 0.45)}) scale(1 ${round(1 - flat * 0.45)})`
    return flat > 0.02 ? `${move} ${turn} ${flatten}` : `${move} ${turn}`
  }

  private placeShine(shine: Element, x: number, y: number, { now }: Character) {
    const { eye } = this.skin.face
    shine.setAttribute('cx', String(round(x + (2.2 + now.gazeX * 1.2) * eye)))
    shine.setAttribute('cy', String(round(y + (-4.2 + now.gazeY * 1.5) * eye)))
    shine.setAttribute('r', String(round(2.3 * eye * eye)))
  }

  private renderHands(character: Character, width: number) {
    const { now, hopHeight, time, grasp, isHappy } = character
    const { peek, hand } = this.skin
    const typing = clamp(now.keyboard, 0, 1)
    const holding = clamp(now.duck / peek, 0, 1)
    const gone = clamp((now.duck - peek - 8) / 40, 0, 1)
    const dangle = clamp(now.legs, 0, 1)
    SIDES.forEach((side, i) => {
      const [restX, restY] = hand(side)
      // em repouso, ao lado do corpo; digitando, sobre as teclas; pendurado, a mão livre abana
      let x = 50 + (restX - 50) * width * (1 + now.bold * 0.4) + now.bend * 3
      let y = restY - clamp(hopHeight / 40, 0, 1) * 34 - (isHappy ? 8 : 0) + now.droop * 8
      x = mix(x, 50 + side * 23, typing) + side * dangle * 9
      y = mix(y, 113 + clamp(i ? now.tapRight : now.tapLeft, 0, 1) * 9, typing)
      y += dangle * (-22 + Math.sin(time * 9) * 9)
      ;[x, y] = placed(character, [x, y])
      // espiando, segura a beirada
      x = mix(x, 50 + side * 36 + character.x, holding)
      y = mix(y, FLOOR - 1 + gone * 14, holding)
      const reach = clamp(i ? now.reachRight : now.reachLeft, 0, 1.1)
      x = mix(x, character.reachTo[i][0], reach)
      y = mix(y, character.reachTo[i][1], reach)
      if (grasp?.side === side) ({ x, y } = grasp)
      this.hands[i] = [x, y]

      const palm = this.palms[i]
      palm.style.display = gone > 0.98 ? 'none' : ''
      palm.setAttribute('cx', String(round(x)))
      palm.setAttribute('cy', String(round(y)))
      palm.setAttribute('r', String(round(9.5 * (1 - gone))))
      const visible = width > 0.5 ? (1 - typing) * (1 - holding) : 0
      this.renderArm(this.arms[i], side, placed(character, bent(character, this.skin.shoulder(side))), [x, y], visible)
    })
  }

  /** a Folha só mostra o braço quando ele estica; o Bichinho, sempre */
  private renderArm(arm: SVGElement, side: Side, [fromX, fromY]: Point, [toX, toY]: Point, visible: number) {
    const length = Math.hypot(toX - fromX, toY - fromY)
    const thickness = clamp(this.skin.hasArms ? 11 : (length - 34) / 3, 0, 11) * visible
    arm.style.display = thickness < 0.5 ? 'none' : ''
    if (thickness < 0.5) return
    const sag = clamp(40 - length, 0, 30) * 0.4 * side
    arm.setAttribute('stroke-width', String(round(thickness * clamp(1.25 - length / 260, 0.55, 1))))
    arm.setAttribute(
      'd',
      `M${round(fromX)} ${round(fromY)}Q${round((fromX + toX) / 2 + sag)} ${round((fromY + toY) / 2)} ${round(toX)} ${round(toY)}`,
    )
  }
}

/** o sobe e desce de quem anda */
const bounceOf = ({ isWalking, stride }: Character) => (isWalking ? Math.abs(Math.sin(stride)) * 5 : 0)

/** onde aparece um ponto do corpo quando ele enverga, engorda, amassa ou cochila */
function bent({ now }: Character, [x, y]: Point): Point {
  const { bend, squash, droop, bold, flat, slant } = now
  const height = 1 - y / 140
  const press = clamp(squash, -0.5, 0.5) * 0.3
  const wide = 1 + bold * 0.44 * Math.sin(Math.PI * clamp(y / 140, 0.08, 0.96))
  return [
    50 + (x - 50) * (1 + press * 0.5) * wide * (1 + flat * 0.3) + bend * 34 * height * height + slant * 40 * height,
    140 - (140 - y) * (1 - press - droop * 0.06) * (1 - flat * 0.62) + Math.abs(bend) * 7 * height ** 3,
  ]
}

/** um ponto preso ao corpo, no lugar do quadro em que aparece */
function placed(character: Character, [x, y]: Point): Point {
  const angle = (character.now.tilt * Math.PI) / 180
  const [pivotX, pivotY] = character.pivot
  const deltaX = x - pivotX
  const deltaY = y - pivotY
  return [
    pivotX + deltaX * Math.cos(angle) - deltaY * Math.sin(angle) + character.x,
    pivotY +
      deltaX * Math.sin(angle) +
      deltaY * Math.cos(angle) +
      character.y +
      character.now.duck -
      character.hopHeight -
      bounceOf(character),
  ]
}

interface Eye {
  x: number
  y: number
  side: Side
  isCode: boolean
  size: number
}

function eyeStroke(character: Character, { x, y, side, isCode, size }: Eye): Stroke {
  const at = (deltaX: number, deltaY: number) => `${round(x + deltaX * size)} ${round(y + deltaY * size)}`
  const { mood, isAsleep, isHappy, now } = character
  if (mood === 'dizzy' && !isAsleep) {
    const spiral = `M${at(0, 0)}C${at(3, -3)} ${at(5, 2)} ${at(0, 4)}C${at(-6, 5)} ${at(-7, -4)} ${at(-1, -7)}`
    return ['thin line', `${spiral}C${at(7, -8)} ${at(10, 2)} ${at(5, 7)}`]
  }
  if (mood === 'effort') return ['line', `M${at(5 * side, -5)}L${at(-5 * side, 0)}L${at(5 * side, 5)}`]
  if (isHappy && !isAsleep)
    return ['line', isCode ? `M${at(-6, 4)}L${at(0, -5)}L${at(6, 4)}` : `M${at(-7, 4)}Q${at(0, -10)} ${at(7, 4)}`]
  const open = clamp(now.eyes, 0, 1)
  if (open < 0.14) return ['line', isCode ? `M${at(-6, 3)}L${at(6, 3)}` : `M${at(-7, 1)}Q${at(0, 8)} ${at(7, 1)}`]

  // o olho do lado para onde ele olha fica mais estreito
  const wide = 1 - Math.max(0, now.gazeX * side) * 0.16
  const big = mood === 'surprise' ? 1.18 : 1
  const height = open * (now.keyboard > 0.4 ? 0.82 : 1) * size * big
  if (isCode) {
    const width = 9 * wide * size
    return [
      'fill',
      `M${round(x - width / 2)} ${round(y - 10 * height)}h${round(width)}v${round(20 * height)}h${round(-width)}z`,
    ]
  }
  const radiusX = round(6.6 * wide * size * big)
  const radii = `${radiusX} ${round(9.6 * height)}`
  return [
    'fill',
    `M${round(x - radiusX)} ${round(y)}a${radii} 0 1 1 ${2 * radiusX} 0a${radii} 0 1 1 ${-2 * radiusX} 0z`,
  ]
}

function lipsStroke(
  { skin, mood, isAsleep, isHappy, isTalking, now }: Character,
  face: Face,
  x: number,
  y: number,
): Stroke {
  const at = (deltaX: number, deltaY: number) => `${round(x + deltaX)} ${round(y + deltaY)}`
  /** a boca aberta: reta em cima e redonda embaixo */
  const open = (width: number, top: number) =>
    `M${at(-width, top)}H${round(x + width)}Q${at(width - 1, 6)} ${at(0, 6)}Q${at(1 - width, 6)} ${at(-width, top)}z`
  if (face === 'code') return isTalking ? ['fill', `M${at(-6, -3)}h12v8h-12z`] : ['line', `M${at(-6, 0)}h12`]
  if (face === 'split')
    return ['line', `M${round(Math.max(x, skin.face.split + 2))} ${round(y)}Q${at(5, 4)} ${at(9, -2)}`]
  if (isAsleep) return ['line', `M${at(-2.5, 1)}a2.5 2.8 0 1 1 5 0a2.5 2.8 0 1 1 -5 0z`]
  if (isTalking) return ['fill', open(5, -2)]
  if (mood === 'surprise') return ['fill', `M${at(-4, 1)}a4 4.8 0 1 1 8 0a4 4.8 0 1 1 -8 0z`]
  if (mood === 'sad' || mood === 'dizzy') return ['line', `M${at(-6, 3)}Q${at(0, -4)} ${at(6, 3)}`]
  if (mood === 'effort') return ['thin line', `M${at(-7, 1)}l3.5 -3l3.5 3l3.5 -3l3.5 3`]
  if (isHappy) return ['fill', open(7.5, -4)]
  if (now.keyboard > 0.4) return ['line', `M${at(-4, 0)}q4 1.6 8 0`]
  // o Bichinho tem boca de gato
  if (skin.hasArms) return ['line', `M${at(-8, -2)}Q${at(-4, 4.5)} ${at(0, -1)}Q${at(4, 4.5)} ${at(8, -2)}`]
  return ['line', `M${at(-6, -1)}Q${at(0, 5.5)} ${at(6, -1)}`]
}

function particleMarkup({ kind, x, y, turn, age, life, tone }: Particle) {
  if (age < 0) return ''
  const opacity = (clamp((life - age) / 0.5, 0, 1) * clamp(age / 0.2, 0, 1)).toFixed(2)
  if (kind === 'snore') {
    const place = `x="${round(x + Math.sin(age * 2.4) * 4)}" y="${round(y)}" font-size="${round(13 + age * 6)}"`
    return `<text class="snore" ${place} opacity="${opacity}">z</text>`
  }
  const place = `translate(${round(x)} ${round(y)}) rotate(${round(turn)}) scale(${round(Math.cos(turn / 40))} 1)`
  return `<rect class="paper-${tone}" x="-4" y="-5.6" width="8" height="11.2" rx="1.6" opacity="${opacity}" transform="${place}"/>`
}
