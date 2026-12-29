// O que liga a pasta aberta ao programa: salvar ao sair, reler ao voltar, os pedidos de fora e o que fica lembrado.
import { onMounted, watch } from 'vue'
import { useWindowEvent } from '@/composables/useWindowEvent'
import { isDesktop, onNativeEvent } from '@/services/native/client'
import { appWindow } from '@/services/native/window'
import { useAppStore } from '@/stores/app.store'
import { workspaceService } from '../services/workspace.service'
import { useDocumentsStore } from '../stores/documents.store'
import { useFolderStore } from '../stores/folder.store'
import { useRecentsStore } from '../stores/recents.store'

export function useDesktopFolder() {
  const app = useAppStore()
  const documents = useDocumentsStore()
  const folder = useFolderStore()
  const recents = useRecentsStore()

  watch(
    () => (app.isHomeOpen ? 'Lauda' : `${documents.title} · Lauda`),
    (title) => appWindow.setTitle(title),
    { immediate: true },
  )

  // o documento que está na tela vai para os recentes
  watch(
    () => (folder.isOnDisk && !app.isHomeOpen ? folder.fullPathOf(documents.path) : null),
    (path) => {
      if (!path) return
      const where = [documents.folderName, ...documents.folder.split('/').filter(Boolean)].join(' / ')
      recents.remember({ c: path, k: 'doc', n: documents.title, s: where })
    },
    { flush: 'post' },
  )

  if (!isDesktop) return

  useWindowEvent('focus', () => folder.refresh())
  useWindowEvent('blur', () => folder.flush())

  appWindow.onCloseRequested(async (e) => {
    if (!folder.isOnDisk || !folder.hasUnsaved()) return
    e.preventDefault()
    await folder.flush()
    if (!folder.hasUnsaved()) appWindow.destroy()
  })

  /** um arquivo ou pasta pedido de fora, como em "Abrir com" */
  async function openRequested() {
    const path = await workspaceService.takeRequested()
    if (path) await folder.open(path)
  }

  onMounted(async () => {
    onNativeEvent('pedido', openRequested)
    await folder.restoreAfterReload()
    await openRequested()
  })
}
