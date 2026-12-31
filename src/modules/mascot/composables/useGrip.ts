// Pegar o Laudinho pela mão: segurar e arrastar o leva pendurado, soltar o deixa ali. Um clique só, ele gosta.
import { ref } from 'vue'
import type { Character } from '../services/character'
import type { Attention } from './useAttention'
import type { Placement } from './usePlacement'
import type { Presence } from './usePresence'
import type { Rest } from './useRest'
import type { Speech } from './useSpeech'
import { useTimers } from './useTimers'

const HOLD = 170
const DRAG = 5

interface Parts {
  svg: SVGSVGElement
  character: Character
  placement: Placement
  presence: Presence
  speech: Speech
  rest: Rest
  attention: Attention
}

export function useGrip({ svg, character, placement, presence, speech, rest, attention }: Parts) {
  const { later, stop } = useTimers()
  let press: { from: PointerEvent; at: PointerEvent } | null = null
  const isHolding = ref(false)

  function lift() {
    if (!press || isHolding.value) return
    stop('hold')
    isHolding.value = true
    attention.forget()
    rest.end()
    speech.close()
    character.standOnRule(false)
    // a mão é a que estava debaixo do mouse no começo, mesmo que ele já tenha andado
    character.grab(...placement.toDrawing(press.from.clientX, press.from.clientY))
    character.drag(...placement.toDrawing(press.at.clientX, press.at.clientY))
    Object.assign(presence, { isHeld: true, isReading: false })
  }

  function onPointerDown(e: PointerEvent) {
    if (e.button) return
    svg.setPointerCapture(e.pointerId)
    press = { from: e, at: e }
    later('hold', HOLD, lift)
  }

  function onPointerMove(e: PointerEvent) {
    if (!press) return
    press.at = e
    if (Math.hypot(e.clientX - press.from.clientX, e.clientY - press.from.clientY) > DRAG) lift()
    if (isHolding.value) character.drag(...placement.toDrawing(e.clientX, e.clientY))
  }

  function onPointerUp() {
    if (!press) return
    press = null
    stop('hold')
    if (isHolding.value) letGo()
    else pet()
  }

  function pet() {
    rest.wake('click')
    presence.isReading = false
    character.smile(1400)
    character.hop()
    if (Math.random() < 0.3) later('answer', 500, () => speech.say('anytime', 8000))
  }

  function letGo() {
    isHolding.value = false
    const isDizzy = placement.release()
    presence.isHeld = false
    later('answer', isDizzy ? 1300 : 650, () => {
      rest.wake()
      attention.look()
      if (isDizzy) speech.say('dizzy', 1500)
      else if (Math.random() < 0.45) speech.say('place', 5000)
    })
  }

  return { isHolding, onPointerDown, onPointerMove, onPointerUp }
}
