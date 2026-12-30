// As falas do Laudinho: o balão abre do tamanho do texto inteiro, e as letras surgem como se alguém digitasse.
import { reactive, watch } from 'vue'
import { phraseAbout, type Topic } from '../domain/phrases'
import type { Character } from '../services/character'
import { useMascotStore } from '../stores/mascot.store'
import type { Placement } from './usePlacement'
import type { Presence } from './usePresence'
import { useTimers } from './useTimers'

const OPENING = 380
/** depois da última letra, o balão espera um pouco, e mais quanto maior o texto */
const READING_TIME = 2200
const READING_TIME_PER_LETTER = 42

/** quem escreve para um pouco no fim da frase e na vírgula */
function pauseAfter(letter: string) {
  if (/[.!?…]/.test(letter)) return 330
  return letter === ',' ? 200 : 30 + Math.random() * 38
}

export function useSpeech(character: Character, placement: Placement, presence: Presence) {
  const mascot = useMascotStore()
  const { later, stop } = useTimers()
  const balloon = reactive({ isOpen: false, letters: [] as string[], typed: 0 })
  let lastTime = -Infinity

  const canTalk = () =>
    mascot.settings.canTalk &&
    presence.isReady &&
    !presence.isReading &&
    !presence.isAsleep &&
    !presence.isPerforming &&
    !presence.isHeld &&
    !placement.isCovered.value

  function sayThis(text: string) {
    if (!canTalk()) return false
    lastTime = performance.now()
    Object.assign(balloon, { isOpen: true, letters: [...text], typed: 0 })
    later('letter', OPENING, typeNext)
    return true
  }

  function typeNext() {
    const { letters } = balloon
    balloon.typed = character.isCalm ? letters.length : balloon.typed + 1
    const letter = letters[balloon.typed - 1]
    if (balloon.typed < letters.length) {
      character.talk(/[\p{L}\d]/u.test(letter) && balloon.typed % 3 !== 0)
      return later('letter', pauseAfter(letter), typeNext)
    }
    character.talk(false)
    later('letter', READING_TIME + letters.length * READING_TIME_PER_LETTER, close)
  }

  /** diz algo sobre o assunto, se já faz um tempo que falou */
  function say(topic: Topic, quiet = 0) {
    if (performance.now() - lastTime < quiet) return false
    return sayThis(phraseAbout(topic, mascot.settings.version))
  }

  function close() {
    stop('letter')
    character.talk(false)
    balloon.isOpen = false
  }
  watch(
    () => !canTalk(),
    (isQuiet) => isQuiet && close(),
  )

  return { balloon, say, sayThis, close }
}
export type Speech = ReturnType<typeof useSpeech>
