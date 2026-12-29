// O que liga o caderno aberto ao navegador: gravar ao sair, reler ao voltar, reabrir ao recarregar e soltar um ZIP na página.
import { onMounted, watch } from 'vue'
import { useWindowEvent } from '@/composables/useWindowEvent'
import { isBrowser } from '@/config/platform'
import { session } from '@/services/storage/session'
import { isZip, notebooksService } from '../services/notebooks.service'
import { useDocumentsStore } from '../stores/documents.store'
import { useFolderStore } from '../stores/folder.store'
import { useNotebooksStore } from '../stores/notebooks.store'

export function useBrowserFolder() {
  if (!isBrowser) return
  const documents = useDocumentsStore()
  const folder = useFolderStore()
  const notebooks = useNotebooksStore()

  // outra aba pode ter mudado os mesmos cadernos
  useWindowEvent('focus', () => {
    folder.refresh()
    notebooks.refresh()
  })
  useWindowEvent('blur', () => folder.flush())
  useWindowEvent('pagehide', () => folder.flush())
  useWindowEvent('beforeunload', (e) => {
    if (!folder.hasUnsaved()) return
    folder.flush()
    e.preventDefault()
  })

  // sem isto, um arquivo solto fora do texto tomaria o lugar do Lauda na aba
  const hasFiles = (e: DragEvent) => !!e.dataTransfer?.types.includes('Files')
  useWindowEvent('dragover', (e) => {
    if (hasFiles(e)) e.preventDefault()
  })
  useWindowEvent('drop', (e) => {
    if (!hasFiles(e)) return
    e.preventDefault()
    const zip = [...e.dataTransfer!.files].find(isZip)
    if (zip) notebooks.openZip(zip)
  })

  onMounted(async () => {
    notebooksService.onChange(notebooks.refresh)
    await notebooks.refresh()
    const opened = session.getOpened()
    await folder.restoreAfterReload()
    if (!folder.root && opened && notebooks.list.some(({ name }) => name === opened.raiz))
      await folder.open(opened.raiz, { select: opened.doc })
    watch(
      () => (folder.root ? { raiz: folder.root, doc: documents.path } : null),
      (value) => session.setOpened(value),
      { immediate: true },
    )
  })
}
