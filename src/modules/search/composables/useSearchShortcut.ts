import { useWindowEvent } from '@/composables/useWindowEvent'
import { hasModifier } from '@/config/platform'
import { useAppStore } from '@/stores/app.store'

export function useSearchShortcut() {
  const app = useAppStore()
  useWindowEvent('keydown', (e) => {
    if (app.isHomeOpen || app.openDiagram || app.isSettingsOpen || !hasModifier(e) || e.key.toLowerCase() !== 'k')
      return
    e.preventDefault()
    app.isSearchOpen = true
  })
}
