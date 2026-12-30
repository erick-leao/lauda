// O que ele faz quando ninguém usa o Lauda: cochila e, dali a pouco, apronta uma cena. Voltou alguém, ele para tudo.
import { onScopeDispose, watch } from 'vue'
import { useWindowEvent } from '@/composables/useWindowEvent'
import type { Character } from '../services/character'
import { SCENES } from '../services/scenes'
import { Stage, type Scene } from '../services/stage'
import { useMascotStore } from '../stores/mascot.store'
import type { Placement } from './usePlacement'
import type { Presence } from './usePresence'
import type { Speech } from './useSpeech'
import { useTimers } from './useTimers'

const SECOND = 1000
/** com o Lauda na frente, a pessoa pode só estar lendo: ele demora mais */
const IDLE = { nap: 120 * SECOND, scene: 90 * SECOND }
const AWAY = { nap: 15 * SECOND, scene: 20 * SECOND }
const betweenScenes = () => (90 + Math.random() * 90) * SECOND
/** depois de tantas cenas sem ninguém voltar, ele só dorme, para não gastar bateria à toa */
const MOST_SCENES = 12
/** quantas das últimas cenas não se repetem */
const RECENT = 6

interface Parts {
  character: Character
  placement: Placement
  presence: Presence
  speech: Speech
}

export function useRest({ character, placement, presence, speech }: Parts) {
  const mascot = useMascotStore()
  const { later, stop } = useTimers()
  const stage = new Stage(character)
  onScopeDispose(() => stage.stop())

  let lastUse = performance.now()
  let isAway = false
  let sceneCount = 0
  let recent: Scene[] = []
  /** a cena que está acontecendo; uma que a pessoa pediu não para com o mouse */
  let current: { scene: Scene; isRequested: boolean } | null = null

  const delays = () => (isAway ? AWAY : IDLE)

  function expectNap() {
    const left = lastUse + delays().nap - performance.now()
    later('rest', Math.max(left, 0) + 50, () => {
      if (performance.now() - lastUse < delays().nap) expectNap()
      else nap()
    })
  }

  function nap() {
    if (presence.isHeld) return expectNap()
    speech.close()
    presence.isAsleep = true
    character.sleep()
    if (!character.isCalm && sceneCount < MOST_SCENES) later('rest', sceneCount ? betweenScenes() : delays().scene, act)
  }

  function pickScene() {
    const fresh = SCENES.filter((scene) => !recent.includes(scene))
    const scene = fresh[Math.floor(Math.random() * fresh.length)]
    recent = [...recent, scene].slice(-RECENT)
    return scene
  }

  async function act({ isRequested = false } = {}) {
    // minimizado ou com algo por cima, ninguém veria
    if (document.hidden || placement.isCovered.value || !presence.isReady) return nap()
    const scene = pickScene()
    current = { scene, isRequested }
    speech.close()
    character.rouse()
    Object.assign(presence, { isAsleep: false, isReading: false, isPerforming: true })
    const isFinished = await stage.play(scene)
    if (!isFinished) return
    current = null
    presence.isPerforming = false
    if (isRequested) return expectNap()
    sceneCount++
    nap()
  }

  /** a pessoa fez alguma coisa; um gesto leve, como mexer o mouse, não para a cena que ela pediu */
  function wake({ isLight = false } = {}) {
    lastUse = performance.now()
    if (!presence.isAsleep && !presence.isPerforming) return
    if (isLight && current?.isRequested) return
    const { isAsleep } = presence
    const caught = isLight && current?.scene.caught
    end()
    expectNap()
    if (caught) later('caught', 350, () => speech.sayThis(caught))
    else if (isAsleep && isLight && Math.random() < 0.35) later('caught', 500, () => speech.say('back', 20 * SECOND))
  }

  /** para o que estiver acontecendo, sem dizer nada */
  function end() {
    sceneCount = 0
    current = null
    stage.stop()
    character.rouse()
    Object.assign(presence, { isAsleep: false, isPerforming: false })
  }

  function showNow() {
    end()
    stop('caught')
    act({ isRequested: true })
  }

  useWindowEvent('blur', () => {
    isAway = true
    lastUse = performance.now()
    if (!presence.isAsleep && !presence.isPerforming) expectNap()
  })
  useWindowEvent('focus', () => {
    isAway = false
    wake({ isLight: true })
  })
  watch(
    () => mascot.sceneRequests,
    // as configurações se fecham antes
    () => later('request', 400, showNow),
  )
  watch(placement.isCovered, (isCovered) => {
    if (isCovered && presence.isPerforming) wake()
  })
  expectNap()

  return { wake, end }
}
export type Rest = ReturnType<typeof useRest>
