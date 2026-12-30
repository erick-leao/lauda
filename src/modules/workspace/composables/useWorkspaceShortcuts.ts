import { useWindowEvent } from '@/composables/useWindowEvent'
import { hasModifier, isBrowser, isMac } from '@/config/platform'
import { useAppStore } from '@/stores/app.store'
import { useDocumentsStore } from '../stores/documents.store'
import { useFolderStore } from '../stores/folder.store'
import { useFolderCommands } from './useFolderCommands'

/** -1 para voltar, 1 para avançar */
function historyStepOf(e: KeyboardEvent): -1 | 1 | undefined {
  const keys: Record<string, -1 | 1> = isMac ? { '[': -1, ']': 1 } : { ArrowLeft: -1, ArrowRight: 1 }
  return (isMac ? e.metaKey : e.altKey) ? keys[e.key] : undefined
}

export function useWorkspaceShortcuts() {
  const app = useAppStore()
  const documents = useDocumentsStore()
  const folder = useFolderStore()
  const { openFolder, openFile, openZip, newDocument } = useFolderCommands()

  useWindowEvent('keydown', (e) => {
    const step = historyStepOf(e)
    if (!step || app.isHomeOpen || app.openDiagram || app.isSettingsOpen) return
    e.preventDefault()
    documents.step(step)
  })

  // F2 renomeia o documento aberto; com o foco em outra linha da lista, é ela que responde
  useWindowEvent('keydown', (e) => {
    if (e.key !== 'F2' || app.isHomeOpen || app.openDiagram || app.isSearchOpen || app.isSettingsOpen) return
    e.preventDefault()
    app.sidebarChoice = true
    documents.startRenamingCurrent()
  })

  useWindowEvent(
    'keydown',
    (e) => {
      if (!hasModifier(e) || e.altKey) return
      const key = e.key.toLowerCase()
      if (key === 's') folder.flush()
      else if (key === 'o') (isBrowser ? openZip : e.shiftKey ? openFile : openFolder)()
      // no navegador a tecla N com Ctrl é dele: abre outra janela
      else if (key === 'n' && !isBrowser) newDocument()
      else return
      e.preventDefault()
    },
    { capture: true },
  )
}
