// O que ele faz quando ninguém usa o Lauda: cochila e, dali a pouco, apronta uma cena. Voltou alguém, ele para tudo.
import { onScopeDispose, watch } from 'vue'
import { useWindowEvent } from '@/composables/useWindowEvent'
import type { Character } from '../services/character'
import { SCENES } from '../services/scenes'
import { Stage, type Gesture, type Scene } from '../services/stage'
import { useMascotStore } from '../stores/mascot.store'
import type { Hat } from './useHat'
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
  hat: Hat
}

export function useRest({ character, placement, presence, speech, hat }: Parts) {
  const mascot = useMascotStore()
  const { later, stop } = useTimers()
  const stage = new Stage(character)
  onScopeDispose(() => stage.stop())

  let lastUse = performance.now()
  let isAway = false
  let sceneCount = 0
  let recent: Scene[] = []
  /** a cena que está acontecendo, e os gestos que não a param */
  let current: { scene: Scene; endures: Gesture[] } | null = null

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

  /** minimizado ou com algo por cima, ninguém o veria */
  const isSeen = () => !document.hidden && !placement.isCovered.value && presence.isReady

  /** diz se a cena chegou ao fim */
  async function perform(scene: Scene, endures: Gesture[] = []) {
    current = { scene, endures }
    speech.close()
    character.rouse()
    Object.assign(presence, { isAsleep: false, isReading: false, isPerforming: true })
    const isFinished = await stage.play(scene)
    if (!isFinished) return false
    current = null
    presence.isPerforming = false
    return true
  }

  async function act() {
    if (!isSeen()) return nap()
    if (!(await perform(pickScene()))) return
    sceneCount++
    nap()
  }

  /** uma cena para quem está olhando: a que a pessoa pediu, ou a do chapéu */
  async function actFor(scene: Scene, endures = scene.endures) {
    if (!isSeen() || presence.isHeld) return
    end()
    if (await perform(scene, endures)) expectNap()
  }

  /** a pessoa fez alguma coisa */
  function wake(gesture: Gesture = 'use') {
    const pause = performance.now() - lastUse
    lastUse = performance.now()
    // quem volta escrevendo ou rolando o texto não quer ver nada
    if (gesture === 'use') stop('caught')
    if (!presence.isAsleep && !presence.isPerforming) return
    if (current?.endures.includes(gesture)) return
    const { isAsleep } = presence
    const caught = current?.scene.caught
    end()
    expectNap()
    if (gesture !== 'move') return
    if (hat.isDue(pause)) later('caught', 700, () => actFor(hat.busking))
    else if (caught) later('caught', 350, () => speech.sayThis(caught))
    else if (isAsleep && Math.random() < 0.35) later('caught', 500, () => speech.say('back', 20 * SECOND))
  }

  /** para o que estiver acontecendo, sem dizer nada */
  function end() {
    sceneCount = 0
    current = null
    stage.stop()
    character.rouse()
    Object.assign(presence, { isAsleep: false, isPerforming: false })
  }

  useWindowEvent('blur', () => {
    isAway = true
    lastUse = performance.now()
    if (!presence.isAsleep && !presence.isPerforming) expectNap()
  })
  useWindowEvent('focus', () => {
    isAway = false
    wake('move')
    if (!hat.owesThanks.value) return
    hat.owesThanks.value = false
    later('caught', 600, () => actFor(hat.thanking))
  })
  // as configurações se fecham antes
  watch(
    () => mascot.sceneRequests,
    () => later('request', 400, () => actFor(pickScene(), ['move'])),
  )
  watch(
    () => mascot.hatRequests,
    () => later('request', 400, () => actFor(hat.busking)),
  )
  watch(placement.isCovered, (isCovered) => {
    if (isCovered && presence.isPerforming) wake()
  })
  expectNap()

  return { wake, end }
}
export type Rest = ReturnType<typeof useRest>
