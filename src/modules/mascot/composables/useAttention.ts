// O que o Laudinho percebe: o mouse, o que se escreve, a rolagem, uma tarefa marcada, um PDF pronto.
import { ref, watch } from 'vue'
import { useWindowEvent } from '@/composables/useWindowEvent'
import { useEditorStore } from '@/modules/editor'
import { usePdfStore } from '@/modules/pdf'
import { useDocumentsStore } from '@/modules/workspace'
import { useAppStore } from '@/stores/app.store'
import { greetingFor } from '../domain/phrases'
import { caretPoint } from '../services/caret-point'
import type { Character } from '../services/character'
import type { Point } from '../types/mascot.types'
import type { Placement } from './usePlacement'
import type { Presence } from './usePresence'
import type { Rest } from './useRest'
import type { Speech } from './useSpeech'
import { useTimers } from './useTimers'

const SECOND = 1000
/** um comentário sobre o texto pede que a pessoa tenha escrito um tanto, e um tempo de silêncio */
const LETTERS_FOR_REMARK = 80
const QUIET_AFTER_REMARK = 180 * SECOND
/** os outros comentários são mais raros ainda */
const QUIET_BEFORE_CHAT = 420 * SECOND
/** a rolagem logo depois de uma tecla é do próprio texto que cresce */
const TYPING_SCROLL = 1200
/** com o mouse a essa distância, ele se levanta */
const NEAR = 50

interface Parts {
  svg: SVGSVGElement
  character: Character
  placement: Placement
  presence: Presence
  speech: Speech
  rest: Rest
}

const isText = (target: EventTarget | null) =>
  target instanceof Element && !!target.closest('.app main :is(.doc, .src)')

export function useAttention({ svg, character, placement, presence, speech, rest }: Parts) {
  const app = useAppStore()
  const editor = useEditorStore()
  const documents = useDocumentsStore()
  const pdf = usePdfStore()
  const { later, stop } = useTimers()
  let mouse: Point | null = null
  let lastKey = -Infinity
  let letterCount = 0
  let hasUnknownKey = false

  function look() {
    if (presence.isAsleep || presence.isHeld || presence.isPerforming) return
    const point = presence.isTyping ? caretPoint() : mouse
    if (point) character.look(...placement.toDrawing(...point))
    else character.gaze(0, 0)
  }

  // ---- a chegada

  let arrivals = 0
  /** ele espia por trás da barra, olha para os lados, sobe e cumprimenta */
  async function arrive() {
    const arrival = ++arrivals
    const wait = (delay: number) => new Promise<void>((resolve) => later('arrival', delay, resolve))
    rest.wake()
    presence.isReady = presence.isReading = false
    character.vanish()
    await wait(500)
    if (arrival !== arrivals) return
    presence.isReady = presence.isReading = true
    placement.place()
    character.gaze(-0.9, -0.2)
    await wait(750)
    character.gaze(0.9, -0.2)
    await wait(550)
    presence.isReading = false
    character.hop(0.9)
    character.smile(1200)
    await wait(520)
    speech.say(Math.random() < 0.4 ? greetingFor(new Date().getHours()) : 'arrival', 20 * SECOND)
  }
  watch(
    () => [app.isHomeOpen, documents.loadCount],
    () => !app.isHomeOpen && arrive(),
    { immediate: true, flush: 'post' },
  )

  // ---- o texto

  function onType(key: string) {
    rest.wake()
    presence.isReading = false
    presence.isTyping = true
    letterCount++
    lastKey = performance.now()
    character.tap(key)
    // o cursor só chega ao lugar novo depois da tecla
    requestAnimationFrame(look)
    later('typing', 1100, () => {
      presence.isTyping = false
      character.putKeyboardAway()
      look()
      if (letterCount > LETTERS_FOR_REMARK && speech.say('writing', QUIET_AFTER_REMARK)) letterCount = 0
    })
  }
  const capture = { capture: true }
  useWindowEvent(
    'keydown',
    (e) => {
      hasUnknownKey = e.key === 'Unidentified'
      if (!isText(e.target) || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key.length === 1 || /^(Backspace|Enter|Delete)$/.test(e.key)) onType(e.key)
    },
    capture,
  )
  // no celular, a tecla não diz qual é
  useWindowEvent('beforeinput', (e) => hasUnknownKey && isText(e.target) && onType(e.data ?? 'Enter'), capture)

  useWindowEvent(
    'scroll',
    (e) => {
      if (!(e.target instanceof Element) || !e.target.closest('.app main')) return
      if (performance.now() - lastKey < TYPING_SCROLL || presence.isHeld || !presence.isReady) return
      rest.wake()
      presence.isReading = true
    },
    capture,
  )

  // ---- o mouse

  /** um clique ou uma seleção que começa fora dele, ou a rolagem em cima dele, passa direto para o texto */
  const isPassable = ref(false)
  useWindowEvent('mousedown', (e) => (isPassable.value = !svg.contains(e.target as Node)), capture)
  useWindowEvent('mouseup', () => (isPassable.value = false), capture)
  function onWheel() {
    isPassable.value = true
    later('wheel', 500, () => (isPassable.value = false))
  }

  const isNear = ([x, y]: Point) => {
    const { left, right, top, bottom } = svg.getBoundingClientRect()
    return Math.hypot(Math.max(left - x, 0, x - right), Math.max(top - y, 0, y - bottom)) < NEAR
  }
  useWindowEvent(
    'mousemove',
    ({ clientX, clientY }) => {
      // o navegador também avisa quando a página muda debaixo de um mouse parado
      if (mouse && Math.hypot(clientX - mouse[0], clientY - mouse[1]) < 3) return
      mouse = [clientX, clientY]
      rest.wake({ isLight: true })
      later('look ahead', 6 * SECOND, () => {
        mouse = null
        if (!presence.isTyping) look()
      })
      if (presence.isReading && isNear(mouse)) presence.isReading = false
      if (!presence.isTyping) look()
    },
    capture,
  )

  useWindowEvent(
    'click',
    ({ target }) => {
      rest.wake()
      if (!(target instanceof HTMLInputElement) || target.type !== 'checkbox' || !isText(target)) return
      // o editor ainda vai mudar o texto
      later('task', 60, () => {
        presence.isReading = false
        character.smile(1500)
        character.hop(0.7)
        if (target.checked) speech.say('task', 6 * SECOND)
      })
    },
    capture,
  )

  // ---- o resto do app

  watch(
    () => editor.mode,
    (mode) => {
      rest.wake()
      presence.isReading = false
      character.show(mode)
      if (mode === 'code') later('code', 900, () => speech.say('code', 60 * SECOND))
    },
  )
  watch(
    () => pdf.savedCount,
    () => {
      rest.wake()
      presence.isReading = false
      character.cheer()
      later('pdf', 1500, () => speech.say('pdf'))
    },
  )

  function blink() {
    later('blink', 2400 + Math.random() * 3800, () => {
      if (!document.hidden && !presence.isPerforming && !presence.isAsleep) character.blink()
      blink()
    })
  }
  blink()

  function chat() {
    later('chat', 30 * SECOND, () => {
      const isAround = document.hasFocus() && !presence.isTyping && !app.isSettingsOpen
      if (isAround && Math.random() < 0.4) speech.say('anytime', QUIET_BEFORE_CHAT)
      chat()
    })
  }
  chat()

  /** alguém mexeu com ele: o que ele ia dizer pode esperar */
  const forget = () => ['arrival', 'code', 'pdf'].forEach(stop)

  return { look, onWheel, isPassable, forget }
}
export type Attention = ReturnType<typeof useAttention>
