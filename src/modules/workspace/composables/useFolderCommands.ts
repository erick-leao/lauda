// Abrir pasta, abrir arquivo e documento novo: os mesmos na tela inicial, na lista, nos atalhos e no menu do Mac.
import { t } from '@/config/i18n'
import { isDesktop } from '@/services/native/client'
import { useAppStore } from '@/stores/app.store'
import { absolutePath, workspaceService } from '../services/workspace.service'
import { useDocumentsStore } from '../stores/documents.store'
import { useFolderStore } from '../stores/folder.store'

export function useFolderCommands() {
  const app = useAppStore()
  const documents = useDocumentsStore()
  const folder = useFolderStore()

  async function choose(choice: 'folder' | 'file' | 'new', title: string) {
    if (!isDesktop) return
    const path = await workspaceService.choosePath(choice, title, t('Sem título') + '.md')
    if (path) await folder.open(path, { isNew: choice === 'new' })
  }

  const openFolder = () => choose('folder', t('Abrir pasta'))
  const openFile = () => choose('file', t('Abrir arquivo'))

  function newDocument() {
    if (folder.isOnDisk) {
      app.isHomeOpen = false
      app.sidebarChoice = true
      documents.startCreating('document', '')
    } else if (folder.emptyRoot) {
      folder.open(absolutePath(folder.emptyRoot.root, t('Início§documento') + '.md'), { isNew: true })
    } else choose('new', t('Novo documento'))
  }

  return { openFolder, openFile, newDocument }
}
