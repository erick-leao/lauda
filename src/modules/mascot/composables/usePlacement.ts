// Onde o Laudinho fica na janela: em cima da barra de formatação, no pé da lista de arquivos ou solto, em pé
// numa linha ---. Os lugares em que ele se apoia têm data-seat no elemento.
import { computed, nextTick, onScopeDispose, ref, shallowRef, watch } from 'vue'
import { useWindowEvent } from '@/composables/useWindowEvent'
import { useAppStore } from '@/stores/app.store'
import type { MascotSize, MascotSpot } from '@/types/mascot.types'
import { clamp } from '@/utils/text'
import { FLOOR } from '../domain/shapes'
import type { Character } from '../services/character'
import { useMascotStore } from '../stores/mascot.store'
import type { Point } from '../types/mascot.types'
import type { Presence } from './usePresence'

const SCALES: Record<MascotSize, number> = { small: 0.36, medium: 0.46, large: 0.6 }
/** a que distância da barra, ou do pé da lista, ele volta para ela ao ser solto */
const SNAP = 46

interface Footing {
  x: number
  y: number
  /** não há nada embaixo: ele traz a própria linha */
  isLoose?: boolean
}

const seat = (name: 'bar' | 'list' | 'notice') => document.querySelector<HTMLElement>(`[data-seat="${name}"]`)

export function usePlacement(svg: SVGSVGElement, character: Character, presence: Presence) {
  const app = useAppStore()
  const mascot = useMascotStore()
  const scale = computed(() => SCALES[mascot.settings.size])
  /** o canto do quadro dele, na janela */
  let origin = { x: 0, y: 0 }
  /** onde está a cabeça dele, para o balão */
  const head = shallowRef({ x: 0, top: 0, bottom: 0 })

  /** com o campo de link aberto, as sugestões aparecem no lugar dele */
  const isBarBusy = ref(false)
  const isCovered = computed(
    () => app.isHomeOpen || app.isSearchOpen || !!app.openDiagram || !!app.popover || isBarBusy.value,
  )

  function onBar(right: number): Footing | null {
    const bar = seat('bar')?.getBoundingClientRect()
    if (!bar?.width) return null
    const s = scale.value
    const x = clamp(bar.right - right, bar.left + 60 * s, bar.right - 62 * s)
    // um aviso aberto fica em cima da barra, e ele sobe no aviso
    const notice = seat('notice')?.getBoundingClientRect()
    if (!notice || x < notice.left - 50 * s || x > notice.right + 50 * s) return { x, y: bar.top + 1 }
    return { x: clamp(x, notice.left + 60 * s, notice.right - 62 * s), y: notice.top + 1 }
  }

  function footingFor(spot: MascotSpot): Footing | null {
    const s = scale.value
    if (spot.place === 'loose') {
      const x = clamp(spot.x * innerWidth, 62 * s + 8, innerWidth - 92 * s)
      const y = clamp(spot.y * innerHeight, 172 * s, innerHeight - 4)
      return { x, y, isLoose: y < innerHeight - 14 }
    }
    const list = spot.place === 'list' && seat('list')?.getBoundingClientRect()
    if (list) return { x: list.right - 88 * s - 12, y: list.bottom - 4 }
    return onBar(spot.place === 'bar' ? spot.right : 84)
  }

  function put({ x, y }: Footing) {
    const s = scale.value
    origin = { x: x - 50 * s, y: y - FLOOR * s }
    svg.setAttribute('width', String(140 * s))
    svg.setAttribute('height', String(180 * s))
    svg.style.transform = `translate(${(origin.x - 20 * s).toFixed(1)}px, ${(origin.y - 30 * s).toFixed(1)}px)`
    head.value = { x: x + 6 * s, top: y - (FLOOR - character.skin.top) * s, bottom: y }
  }

  /** põe o Laudinho no lugar; animado, ele vai até lá de onde estava */
  function place({ isAnimated = false } = {}) {
    if (presence.isHeld) return
    isBarBusy.value = !!seat('bar')?.querySelector('input')
    const footing = footingFor(mascot.settings.spot)
    if (!footing) return character.vanish()
    const before = origin
    put(footing)
    character.standOnRule(!!footing.isLoose && presence.isReady)
    if (isAnimated) moveFrom(before)
    stand()
  }

  function moveFrom(before: { x: number; y: number }) {
    const s = scale.value
    character.moveFrom(character.x + (before.x - origin.x) / s, character.y + (before.y - origin.y) / s)
  }

  /** em pé, abaixado ou escondido, conforme o que está na tela */
  function stand() {
    if (presence.isHeld) return
    const ducks = presence.isReading && mascot.settings.spot.place !== 'list'
    character.stay(!presence.isReady || isCovered.value ? 'gone' : ducks ? 'peeking' : 'up')
  }

  /** o lugar em que ele cai se for solto agora, e o que falta para chegar nele */
  function release() {
    const s = scale.value
    const x = origin.x + (50 + character.x) * s
    const y = origin.y + (FLOOR + character.y) * s
    const bar = seat('bar')?.getBoundingClientRect()
    const list = seat('list')?.getBoundingClientRect()
    if (bar && x > bar.left + 20 && x < bar.right - 10 && Math.abs(y - bar.top) < SNAP)
      mascot.settings.spot = { place: 'bar', right: bar.right - x }
    else if (list && x > list.left && x < list.right && Math.abs(y - list.bottom) < SNAP)
      mascot.settings.spot = { place: 'list' }
    else mascot.settings.spot = { place: 'loose', x: x / innerWidth, y: (y + 8) / innerHeight }

    const before = origin
    const footing = footingFor(mascot.settings.spot)!
    put(footing)
    character.standOnRule(!!footing.isLoose)
    return character.drop(character.x + (before.x - origin.x) / s, character.y + (before.y - origin.y) / s)
  }

  /** até onde há lugar à direita dele, nas medidas do desenho: o fim da barra, ou o da janela */
  function room() {
    const bar = mascot.settings.spot.place === 'bar' && seat('bar')?.getBoundingClientRect()
    return toDrawing(bar ? bar.right : innerWidth, 0)[0]
  }

  /** um ponto da janela, nas medidas do desenho dele */
  const toDrawing = (x: number, y: number): Point => [(x - origin.x) / scale.value, (y - origin.y) / scale.value]

  // a barra e a lista mudam de tamanho com a janela, com os painéis e com o que há nelas
  const sizes = new ResizeObserver(() => place())
  function followSeats() {
    sizes.disconnect()
    for (const element of [seat('bar'), seat('bar')?.closest('main'), seat('list')]) if (element) sizes.observe(element)
    place()
  }
  onScopeDispose(() => sizes.disconnect())
  useWindowEvent('resize', () => place())
  watch(() => [app.isSidebarOpen, app.isWide, mascot.settings.size], followSeats, { flush: 'post' })
  watch(
    () => [app.notice, app.question],
    () => place({ isAnimated: presence.isReady && !isCovered.value }),
    { flush: 'post' },
  )
  watch([isCovered, () => presence.isReady, () => presence.isReading], stand)
  nextTick(followSeats)

  return { place, stand, release, head, scale, isCovered, room, toDrawing }
}
export type Placement = ReturnType<typeof usePlacement>
