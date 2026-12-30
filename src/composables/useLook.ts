import { computed } from 'vue'
import { useAppStore } from '@/stores/app.store'
import type { ReadingLook } from '@/types/reading.types'

/** cada parte da aparência da leitura, para ligar a um controle */
export function useLook() {
  const app = useAppStore()
  const part = <K extends keyof ReadingLook>(key: K) =>
    computed<ReadingLook[K]>({
      get: () => app.look[key],
      set: (value) => {
        app.look = { ...app.look, [key]: value }
      },
    })
  return { style: part('style'), size: part('size'), width: part('width') }
}
