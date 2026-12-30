// O movimento do Laudinho: molas, pulos e o balanço de quando alguém o segura pela mão. Quem o põe na tela é
// character-drawing.ts. Só pede quadros ao navegador enquanto algo se mexe: parado, não gasta nada.
import type { MascotVersion } from '@/types/mascot.types'
import { clamp } from '@/utils/text'
import { FLOOR } from '../domain/shapes'
import type { Face, Mood, Point, Posture, Side, Skin } from '../types/mascot.types'
import { CharacterDrawing } from './character-drawing'
import { SKINS } from './skins'

/** rigidez e freio de cada mola */
const SPRINGS = {
  gazeX: [170, 21],
  gazeY: [170, 21],
  bend: [120, 9],
  duck: [150, 19],
  eyes: [900, 55],
  keyboard: [220, 24],
  tapLeft: [1500, 60],
  tapRight: [1500, 60],
  squash: [420, 17],
  droop: [40, 10],
  turn: [110, 19],
  bold: [190, 12],
  flat: [320, 15],
  slant: [140, 11],
  reachLeft: [300, 28],
  reachRight: [300, 28],
  rule: [160, 20],
  wag: [90, 5],
  tilt: [170, 13],
  legs: [200, 16],
} satisfies Record<string, [stiffness: number, damping: number]>
export type Spring = keyof typeof SPRINGS
type Springs = Record<Spring, number>
const NAMES = Object.keys(SPRINGS) as Spring[]
/** estas se medem em pontos ou em graus, e não de 0 a 1 */
const isLong = (name: Spring) => name === 'duck' || name === 'tilt'
const springs = (): Springs => Object.fromEntries(NAMES.map((name) => [name, 0])) as Springs

/** quanto ele desce para sumir por inteiro */
const GONE = 210
/** o braço em repouso; pendurado, ele estica */
const ARM = 34
const GRAVITY = 1900
/** dali em diante, o sacolejo o deixa tonto */
const DIZZY_FROM = 5200
/** dormindo, ele solta uns "z" e depois só dorme, para não gastar bateria a noite toda */
const SNORES = 8
const STEP = 1 / 120

export interface Particle {
  kind: 'snore' | 'paper'
  x: number
  y: number
  speedX: number
  speedY: number
  gravity: number
  turn: number
  spin: number
  /** começa negativa se ainda vai aparecer */
  age: number
  life: number
  tone: number
}

/** a mão que alguém está segurando, e para onde ela vai */
interface Grasp {
  side: Side
  x: number
  y: number
  toX: number
  toY: number
  shake: number
}

export class Character {
  skin: Skin
  face: Face = 'visual'
  previousFace: Face = 'visual'
  mood: Mood = 'calm'
  isHappy = false
  isAsleep = false
  isTalking = false
  /** sem pulos nem balanço */
  isCalm: boolean

  /** onde cada mola está, para onde vai e a que velocidade */
  now = springs()
  to = springs()
  speed = springs()

  /** o quanto ele está longe do lugar dele */
  x = 0
  y = 0
  hopHeight = 0
  isWalking = false
  /** em que ponto do passo ele está */
  stride = 0
  time = 0
  grasp: Grasp | null = null
  /** o ponto em torno do qual ele gira */
  pivot: Point = [50, FLOOR]
  /** a tecla que está afundada no teclado dele */
  pressedKey = 0
  reachTo: [left: Point, right: Point] = [
    [0, 0],
    [0, 0],
  ]
  particles: Particle[] = []
  onLand = () => {}

  private speedX = 0
  private speedY = 0
  private hopSpeed = 0
  /** solto, ele volta para o lugar */
  private isSettling = false
  private isLeftHand = false
  private frame = 0
  private lastFrame = 0
  private snores = 0
  private drawing: CharacterDrawing
  private timers: Record<string, ReturnType<typeof setTimeout>> = {}

  constructor(svg: SVGSVGElement, { version = 'sheet' as MascotVersion, isCalm = false } = {}) {
    this.skin = SKINS[version]
    this.isCalm = isCalm
    this.now.eyes = this.to.eyes = this.now.turn = this.to.turn = 1
    this.drawing = new CharacterDrawing(svg, this.skin)
    this.drawing.render(this)
  }

  /** as coisas de uma cena ficam atrás ou na frente dele */
  get stageBehind() {
    return this.drawing.back
  }
  get stageFront() {
    return this.drawing.front
  }

  changeVersion(version: MascotVersion) {
    if (this.skin.version === version) return
    this.skin = SKINS[version]
    this.drawing = new CharacterDrawing(this.drawing.svg, this.skin)
    this.drawing.render(this)
  }

  destroy() {
    cancelAnimationFrame(this.frame)
    // um quadro marcado para sempre: ninguém mais o acorda
    this.frame = -1
    Object.values(this.timers).forEach(clearTimeout)
  }

  private later(name: string, delay: number, run: () => void) {
    clearTimeout(this.timers[name])
    this.timers[name] = setTimeout(run, delay)
  }

  // ---- o que se pede a ele

  /** olha para um ponto do desenho */
  look(x: number, y: number) {
    const deltaX = x - this.skin.face.x - this.x
    const deltaY = y - this.skin.face.y - this.y
    const distance = Math.hypot(deltaX, deltaY) || 1
    const reach = Math.min(1, distance / 180)
    this.gaze((deltaX / distance) * reach, (deltaY / distance) * reach)
  }

  /** olha para um lado: 0, 0 é para a frente */
  gaze(x: number, y: number) {
    this.to.gazeX = x
    this.to.gazeY = y
    if (!this.isAsleep && !this.grasp) this.to.bend = this.isCalm ? 0 : x * 0.32
    this.wake()
  }

  /** uma tecla: uma mão de cada vez */
  tap(key: string) {
    this.isLeftHand = !this.isLeftHand
    this.now[this.isLeftHand ? 'tapLeft' : 'tapRight'] = 1
    this.to.keyboard = 1
    const side = this.isLeftHand ? [0, 1, 2, 6] : [3, 4, 5, 8]
    this.pressedKey = key === ' ' ? 7 : side[Math.floor(Math.random() * 4)]
    if (!this.isCalm) {
      this.speed.bend += this.isLeftHand ? -0.5 : 0.5
      this.speed.wag += this.isLeftHand ? -1.6 : 1.6
      if (key === 'Enter') this.speed.squash += 4
    }
    this.wake()
  }

  putKeyboardAway() {
    this.to.keyboard = 0
    this.wake()
  }

  /** leva as mãos a um ponto do desenho; sem ponto, elas voltam */
  reach(left: Point | null = null, right: Point | null = null) {
    if (left) this.reachTo[0] = left
    if (right) this.reachTo[1] = right
    this.to.reachLeft = left ? 1 : 0
    this.to.reachRight = right ? 1 : 0
    this.wake()
  }

  stay(posture: Posture) {
    const duck = { up: 0, peeking: this.skin.peek, gone: GONE }[posture]
    if (this.to.duck === duck) return
    this.to.duck = duck
    this.wake()
  }

  /** já escondido, sem mostrar a descida */
  vanish() {
    this.now.duck = this.to.duck = GONE
    this.speed.duck = 0
    this.drawing.render(this)
  }

  hop(force = 1) {
    if (this.isCalm || this.hopHeight || this.grasp) return
    this.hopSpeed = 330 * force
    this.speed.squash -= 5
    this.wake()
  }

  blink() {
    if (this.isAsleep) return
    this.to.eyes = 0
    this.wake()
    this.later('blink', 90, () => {
      if (this.isAsleep) return
      this.to.eyes = 1
      this.wake()
    })
  }

  smile(duration: number) {
    this.isHappy = true
    if (!this.isCalm) this.speed.wag += 9
    this.wake()
    this.later('smile', duration, () => {
      this.isHappy = false
      this.wake()
    })
  }

  feel(mood: Mood, duration = 0) {
    this.mood = mood
    this.isHappy = false
    this.wake()
    clearTimeout(this.timers.smile)
    clearTimeout(this.timers.mood)
    if (duration) this.later('mood', duration, () => this.feel('calm'))
  }

  /** abre e fecha a boca enquanto fala */
  talk(isOpen: boolean) {
    if (this.isTalking === isOpen) return
    this.isTalking = isOpen
    this.wake()
  }

  sleep() {
    if (this.isAsleep) return
    this.isAsleep = true
    this.to.eyes = 0
    this.to.droop = 1
    this.to.keyboard = 0
    this.isHappy = false
    this.mood = 'calm'
    this.gaze(0.1, 0.7)
    this.to.bend = this.isCalm ? 0.15 : 0.55
    this.snores = 0
    if (!this.isCalm) this.later('snore', 500, () => this.snore())
    this.wake()
  }

  rouse() {
    if (!this.isAsleep) return
    this.isAsleep = false
    clearTimeout(this.timers.snore)
    this.particles = this.particles.filter((particle) => particle.kind !== 'snore')
    this.to.eyes = 1
    this.to.droop = this.to.bend = 0
    this.hop(0.55)
    this.wake()
  }

  private snore() {
    if (++this.snores > SNORES) return
    this.particles.push({
      kind: 'snore',
      x: 92 + this.x,
      y: 4 + this.now.duck + this.skin.top * 0.5,
      speedX: 7,
      speedY: -17,
      gravity: 0,
      turn: 0,
      spin: 0,
      age: 0,
      life: 2.9,
      tone: 0,
    })
    this.wake()
    this.later('snore', 1900, () => this.snore())
  }

  /** pula e solta folhinhas */
  cheer() {
    this.smile(2600)
    this.hop(1.25)
    this.later('cheer', 780, () => this.hop(0.9))
    this.throwPaper(50 + this.x, 20)
  }

  throwPaper(x: number, y: number, count = 18) {
    if (this.isCalm) return
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2
      const force = 150 + Math.random() * 170
      this.particles.push({
        kind: 'paper',
        x,
        y,
        speedX: Math.cos(angle) * force,
        speedY: Math.sin(angle) * force,
        gravity: 330,
        turn: Math.random() * 360,
        spin: (Math.random() - 0.5) * 700,
        age: -0.12,
        life: 1.5 + Math.random() * 0.6,
        tone: i % 3,
      })
    }
    this.wake()
  }

  /** vira-se e mostra o outro rosto */
  show(face: Face) {
    if (this.face === face) return
    if (this.now.turn > 0.5) this.previousFace = this.face
    this.face = face
    this.now.turn = this.isCalm ? 1 : 0
    this.speed.turn = 0
    this.to.turn = 1
    this.hop(0.45)
    this.wake()
  }

  /** solto na tela, ele pisa numa linha --- */
  standOnRule(hasRule: boolean) {
    this.to.rule = hasRule ? 1 : 0
    this.wake()
  }

  /** volta ao lugar dele depois de uma cena */
  comeBack() {
    this.rouse()
    this.reach()
    this.to.bold = this.to.flat = this.to.slant = 0
    this.isWalking = false
    this.feel('calm')
    if (this.grasp || this.isSettling || !this.x) return
    this.speedX = 0
    this.isSettling = true
    this.wake()
  }

  // ---- pendurado pela mão

  /** pega a mão que está mais perto e a leva a um ponto do desenho */
  grab(x: number, y: number) {
    const side: Side = x > 50 + this.x ? 1 : -1
    const [handX, handY] = this.drawing.hands[side > 0 ? 1 : 0]
    this.rouse()
    this.reach()
    for (const name of ['keyboard', 'duck', 'droop', 'bold', 'flat', 'slant'] as const) this.to[name] = 0
    this.hopHeight = this.hopSpeed = 0
    this.isSettling = false
    this.y += this.now.duck
    this.now.duck = 0
    this.grasp = { side, x: handX, y: handY, toX: x, toY: y, shake: 0 }
    this.pivot = this.skin.shoulder(side)
    this.to.legs = 1
    this.feel('surprise', 450)
  }

  drag(x: number, y: number) {
    if (!this.grasp) return
    this.grasp.toX = x
    this.grasp.toY = y
    this.wake()
  }

  /** solta: ele cai dali até o lugar dele, que passa a ser outro. Diz se ficou tonto */
  drop(x: number, y: number) {
    const isDizzy = !!this.grasp && this.grasp.shake > DIZZY_FROM
    this.grasp = null
    this.speedX *= 0.25
    this.speedY = Math.min(this.speedY, 0) * 0.3
    this.to.tilt = this.to.bend = this.to.legs = 0
    this.isHappy = false
    this.moveFrom(x, y)
    if (isDizzy) this.feel('dizzy', 1900)
    return isDizzy
  }

  /** o lugar dele mudou, e ele vai de onde estava até lá */
  moveFrom(x: number, y: number) {
    this.x = x
    this.y = y
    this.isSettling = true
    this.wake()
  }

  private hang(time: number, grasp: Grasp) {
    const [shoulderX, shoulderY] = this.pivot
    // a mão corre até o mouse e depois anda junto com ele
    const follow = 1 - Math.exp(-time * 38)
    grasp.x += (grasp.toX - grasp.x) * follow
    grasp.y += (grasp.toY - grasp.y) * follow
    const deltaX = grasp.x - shoulderX - this.x
    const deltaY = grasp.y - shoulderY - this.y
    const distance = Math.hypot(deltaX, deltaY) || 1
    // o braço é um elástico, e fica duro quando já esticou muito
    const stretch = Math.max(0, distance - ARM)
    const pull = stretch * 62 + Math.max(0, stretch - 70) ** 2 * 1.4
    const drag = this.isCalm ? 14 : 3.4
    this.speedX += ((deltaX / distance) * pull - this.speedX * drag) * time
    this.speedY += ((deltaY / distance) * pull + GRAVITY - this.speedY * drag) * time
    this.x += this.speedX * time
    this.y += this.speedY * time

    const pace = Math.hypot(this.speedX, this.speedY)
    grasp.shake = Math.max(0, grasp.shake + (pace > 700 ? pace * 4 : -1400) * time)
    const angle = clamp((Math.atan2(deltaX, -deltaY) * 180) / Math.PI, -75, 75)
    this.to.tilt = angle * 0.8 - grasp.side * 13
    this.to.bend = clamp(-this.speedX / 1500, -0.7, 0.7)
    this.to.gazeX = clamp(deltaX / 50, -1, 1)
    this.to.gazeY = -0.9
    if (pace > 620 && this.mood === 'calm') this.isHappy = true
    else if (pace < 240) this.isHappy = false
  }

  /** cai, sobe ou anda até o lugar dele */
  private settle(time: number) {
    this.speedX += (-this.x * 150 - this.speedX * 17) * time
    this.x += this.speedX * time
    if (this.y < 0) {
      this.speedY += GRAVITY * 0.9 * time
      this.y += this.speedY * time
      if (this.y >= 0) {
        this.speed.squash += clamp(this.speedY / 55, 1.5, 8)
        this.land()
      }
    } else if (this.y > 0) {
      this.speedY += (-this.y * 260 - this.speedY * 26) * time
      this.y += this.speedY * time
      if (this.y < 0.3) this.land()
    }
    if (this.y || Math.abs(this.x) > 0.2 || Math.abs(this.speedX) > 2) return
    this.x = this.speedX = 0
    this.isSettling = false
  }

  private land() {
    this.y = this.speedY = 0
    this.onLand()
  }

  // ---- o tempo passa

  wake() {
    if (this.frame) return
    this.lastFrame = performance.now()
    const step = (now: number) => {
      let left = Math.min(0.05, (now - this.lastFrame) / 1000)
      this.lastFrame = now
      // o primeiro quadro pode vir com a hora de antes do pedido
      let isMoving = left <= 0.0005
      for (; left > 0.0005; left -= STEP) isMoving = this.advance(Math.min(left, STEP)) || isMoving
      this.drawing.render(this)
      this.frame = isMoving ? requestAnimationFrame(step) : 0
    }
    this.frame = requestAnimationFrame(step)
  }

  /** diz se ainda há algo se mexendo */
  private advance(time: number) {
    this.time += time
    let isMoving = !!this.grasp || this.isSettling
    if (this.grasp) this.hang(time, this.grasp)
    else if (this.isSettling) this.settle(time)

    for (const name of NAMES) {
      const [stiffness, damping] = SPRINGS[name]
      const left = this.to[name] - this.now[name]
      const scale = isLong(name) ? 60 : 1
      if (Math.abs(left) < 0.002 * scale && Math.abs(this.speed[name]) < 0.01 * scale) {
        this.now[name] = this.to[name]
        this.speed[name] = 0
        continue
      }
      this.speed[name] += (left * stiffness - this.speed[name] * damping) * time
      this.now[name] += this.speed[name] * time
      isMoving = true
    }
    if (this.hopSpeed || this.hopHeight) {
      this.hopHeight += this.hopSpeed * time
      this.hopSpeed -= 1500 * time
      if (this.hopHeight <= 0) {
        this.speed.squash += clamp(-this.hopSpeed / 60, 0, 6)
        this.hopHeight = this.hopSpeed = 0
      }
      isMoving = true
    }
    return this.advanceParticles(time) || isMoving
  }

  private advanceParticles(time: number) {
    if (!this.particles.length) return false
    for (const particle of this.particles) {
      particle.age += time
      if (particle.age < 0) continue
      particle.speedY += particle.gravity * time
      if (particle.gravity) particle.speedX *= 1 - 1.2 * time
      particle.x += particle.speedX * time
      particle.y += particle.speedY * time
      particle.turn += particle.spin * time
    }
    this.particles = this.particles.filter(({ age, life }) => age < life)
    return true
  }
}
