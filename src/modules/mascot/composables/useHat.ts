// O chapéu do Laudinho, com a placa que o coelho segura e o que a pessoa responde a ela.
import { reactive, ref } from 'vue'
import { useSupportPage } from '@/composables/useSupportPage'
import { useWindowEvent } from '@/composables/useWindowEvent'
import { isLongPause } from '../domain/invitation'
import { busking, thanking, type HatHost } from '../services/hat/busking'
import { useMascotStore } from '../stores/mascot.store'
import type { Point, SignKind, SignSpot } from '../types/mascot.types'
import type { Placement } from './usePlacement'

export function useHat(placement: Placement) {
  const mascot = useMascotStore()
  const openSupportPage = useSupportPage()
  let mouse: Point = [-1e4, -1e4]
  const sign = reactive({
    kind: null as SignKind | null,
    spot: { x: 0, y: 0, unit: 1 } as SignSpot,
    isReading: false,
    answer: null as 'yes' | 'no' | null,
  })
  /** a pessoa foi à página de apoio e ainda não voltou */
  const owesThanks = ref(false)

  const host: HatHost = {
    mouse: () => placement.toDrawing(...mouse),
    room: placement.room,
    openSign: (kind, spot) => Object.assign(sign, { kind, spot, answer: null, isReading: false }),
    closeSign: () => (sign.kind = null),
    reply: () => sign,
    onNoticed: mascot.noticeHat,
  }

  const capture = { capture: true }
  for (const name of ['pointermove', 'pointerdown'] as const)
    useWindowEvent(name, ({ clientX, clientY }) => (mouse = [clientX, clientY]), capture)
  // um clique fora da placa é um não
  useWindowEvent(
    'pointerdown',
    ({ target }) => {
      if (sign.kind && !(target as Element).closest('.rabbit-sign')) sign.answer ??= 'no'
    },
    capture,
  )

  /** o navegador só abre dentro do clique: em outra hora, a versão de navegador bloquearia a aba */
  async function accept() {
    sign.answer = 'yes'
    owesThanks.value = await openSupportPage()
  }

  const isDue = (pause: number) => isLongPause(pause) && mascot.canShowHat()

  return { sign, owesThanks, accept, isDue, busking: busking(host), thanking: thanking(host) }
}
export type Hat = ReturnType<typeof useHat>
