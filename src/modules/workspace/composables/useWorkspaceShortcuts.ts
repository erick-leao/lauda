import { useWindowEvent } from '@/composables/useWindowEvent'
import { hasModifier, isMac } from '@/config/platform'
import { isDesktop } from '@/services/native/client'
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
  const { openFolder, openFile, newDocument } = useFolderCommands()

  useWindowEvent('keydown', (e) => {
    const step = historyStepOf(e)
    if (!step || app.isHomeOpen || app.openDiagram) return
    e.preventDefault()
    documents.step(step)
  })

  if (!isDesktop) return
  useWindowEvent(
    'keydown',
    (e) => {
      if (!hasModifier(e) || e.altKey) return
      const key = e.key.toLowerCase()
      if (key === 's') folder.flush()
      else if (key === 'o') (e.shiftKey ? openFile : openFolder)()
      else if (key === 'n') newDocument()
      else return
      e.preventDefault()
    },
    { capture: true },
  )
}
