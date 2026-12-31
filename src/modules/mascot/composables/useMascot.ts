// Junta as partes do Laudinho. O desenho é um SVG que ele mesmo escreve, e não um componente: muda a cada quadro.
import { onScopeDispose, watch } from 'vue'
import { useEditorStore } from '@/modules/editor'
import type { MascotVersion } from '@/types/mascot.types'
import { Character } from '../services/character'
import { useMascotStore } from '../stores/mascot.store'
import { useAttention } from './useAttention'
import { useGrip } from './useGrip'
import { useHat } from './useHat'
import { usePlacement } from './usePlacement'
import { usePresence } from './usePresence'
import { useRest } from './useRest'
import { useSpeech } from './useSpeech'
import { useTimers } from './useTimers'

/** ao trocar de versão, ele pisca entre as duas antes de ficar na nova */
const FLASHES = 5
const FLASH = 130

export function useMascot() {
  const mascot = useMascotStore()
  const editor = useEditorStore()
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('class', 'mascot')
  const character = new Character(svg, {
    version: mascot.settings.version,
    isCalm: mascot.movement === 'calm',
  })
  character.face = character.previousFace = editor.mode
  character.vanish()
  onScopeDispose(() => character.destroy())

  const presence = usePresence()
  const placement = usePlacement(svg, character, presence)
  const speech = useSpeech(character, placement, presence)
  const hat = useHat(placement)
  const rest = useRest({ character, placement, presence, speech, hat })
  const attention = useAttention({ svg, character, placement, presence, speech, rest })
  const grip = useGrip({ svg, character, placement, presence, speech, rest, attention })
  const { later } = useTimers()

  watch(
    () => mascot.movement,
    (movement) => {
      character.isCalm = movement === 'calm'
      character.hop()
    },
  )
  watch(
    () => mascot.settings.version,
    (version, before) => {
      rest.end()
      speech.close()
      if (character.isCalm) changeTo(version)
      else flashTo(version, before)
    },
  )
  // levado pela mão, o lugar já foi posto; escolhido nas configurações, ele some de um e aparece no outro
  watch(
    () => mascot.settings.spot,
    () => {
      if (presence.isHeld) return
      rest.end()
      speech.close()
      presence.isReady = presence.isReading = false
      later('move', 420, () => {
        presence.isReady = true
        placement.place()
      })
    },
    { flush: 'sync' },
  )

  function changeTo(version: MascotVersion) {
    character.changeVersion(version)
    placement.place()
  }

  function flashTo(version: MascotVersion, before: MascotVersion) {
    svg.classList.add('is-changing')
    let count = 0
    const flash = () => {
      changeTo(count % 2 ? before : version)
      if (++count < FLASHES) return later('flash', FLASH, flash)
      svg.classList.remove('is-changing')
      character.throwPaper(50, 60, 14)
      character.smile(1300)
      character.hop(0.9)
    }
    later('flash', FLASH, flash)
  }

  return { svg, placement, speech, grip, attention, hat }
}
