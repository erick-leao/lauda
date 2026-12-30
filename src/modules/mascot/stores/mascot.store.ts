// As escolhas de quem usa sobre o Laudinho, lembradas entre uma vez e outra.
import { defineStore } from 'pinia'
import { computed, reactive, ref, watch } from 'vue'
import { preferences } from '@/services/storage/preferences'
import { useAppStore } from '@/stores/app.store'
import type { MascotMovement, MascotSettings, MascotSpot } from '@/types/mascot.types'

const DEFAULTS: MascotSettings = {
  isVisible: true,
  version: 'creature',
  size: 'medium',
  spot: { place: 'bar', right: 84 },
  canTalk: true,
}
/** ao escolher um lugar nas configurações, onde ele começa; dali a pessoa o leva pela mão */
export const FIRST_SPOTS: Record<MascotSpot['place'], MascotSpot> = {
  bar: DEFAULTS.spot,
  list: { place: 'list' },
  loose: { place: 'loose', x: 0.9, y: 0.86 },
}

export const useMascotStore = defineStore('mascot', () => {
  const app = useAppStore()
  const settings = reactive<MascotSettings>({ ...DEFAULTS, ...preferences.get('laudinho') })
  watch(settings, (value) => preferences.set('laudinho', { ...value }))

  /** sem escolha, vale o ajuste do sistema */
  const movement = computed<MascotMovement>({
    get: () => settings.movement ?? (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'calm' : 'full'),
    set: (value) => {
      settings.movement = value
    },
  })
  const place = computed<MascotSpot['place']>({
    get: () => settings.spot.place,
    set: (value) => {
      settings.spot = FIRST_SPOTS[value]
    },
  })

  /** cada pedido para ver uma cena agora, em vez de esperar o Lauda ficar parado */
  const sceneRequests = ref(0)
  function showScene() {
    app.isSettingsOpen = false
    sceneRequests.value++
  }

  return { settings, movement, place, sceneRequests, showScene }
})
