import { useWindowEvent } from '@/composables/useWindowEvent'
import { hasModifier } from '@/config/platform'
import { usePdfStore } from '../stores/pdf.store'

/** Ctrl P. Sem isto, o motor da janela imprimiria o app com botões e tudo, também na tela inicial. */
export function usePdfShortcut() {
  const pdf = usePdfStore()
  useWindowEvent(
    'keydown',
    (e) => {
      if (!hasModifier(e) || e.altKey || e.shiftKey || e.key.toLowerCase() !== 'p') return
      e.preventDefault()
      if (!e.repeat) pdf.exportDocument()
    },
    { capture: true },
  )
}
