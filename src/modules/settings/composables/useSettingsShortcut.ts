import { useWindowEvent } from '@/composables/useWindowEvent'
import { hasModifier } from '@/config/platform'
import { useAppStore } from '@/stores/app.store'

/** Ctrl e vírgula, como em outros programas. Com um diagrama aberto, as teclas são do editor dele. */
export function useSettingsShortcut() {
  const app = useAppStore()
  useWindowEvent('keydown', (e) => {
    if (app.openDiagram || !hasModifier(e) || e.altKey || e.key !== ',') return
    e.preventDefault()
    app.openSettings()
  })
}
