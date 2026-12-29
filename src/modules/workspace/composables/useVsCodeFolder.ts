// O que liga o documento aberto ao VS Code: o texto que muda dos dois lados, o tema, o salvar e o desfazer.
import { onMounted, ref } from 'vue'
import { useWindowEvent } from '@/composables/useWindowEvent'
import { hasModifier } from '@/config/platform'
import { setup } from '@/services/vscode/client'
import { currentTheme, onThemeChange } from '@/services/vscode/theme'
import { useAppStore } from '@/stores/app.store'
import { swallow } from '@/utils/dom'
import { vscodeService } from '../services/vscode.service'
import { useDocumentsStore } from '../stores/documents.store'
import { useFolderStore } from '../stores/folder.store'

export function useVsCodeFolder() {
  const app = useAppStore()
  const documents = useDocumentsStore()
  const folder = useFolderStore()
  const isReady = ref(false)

  /** os outros documentos da pasta, para os links e o "Citado em"; um pedido espera o anterior */
  let reading = Promise.resolve()
  const readOthers = () => {
    reading = reading.then(folder.refresh)
  }

  app.theme = currentTheme()
  onThemeChange((theme) => {
    app.theme = theme
  })
  // a lista de arquivos é a do VS Code
  app.sidebarChoice = false

  vscodeService.onChange(folder.takeFromHost)
  vscodeService.onSaved(folder.markSaved)
  vscodeService.onBeforeSave(folder.deliver)
  vscodeService.onFilesChange(readOthers)
  vscodeService.onGoTo((anchor) => documents.open(documents.path, { anchor }))

  useWindowEvent('blur', () => folder.flush())
  useWindowEvent('pagehide', () => folder.flush())

  // o desfazer fora do texto, como num botão. Se a tecla fosse direto ao VS Code, ele desfaria antes de receber
  // o que acabou de ser escrito
  useWindowEvent(
    'keydown',
    (e) => {
      const key = e.key.toLowerCase()
      if (!hasModifier(e) || (key !== 'z' && key !== 'y') || app.openDiagram) return
      if ((e.target as Element).closest?.('.doc,textarea,input')) return
      swallow(e)
      folder.travel(key === 'z' && !e.shiftKey ? 'undo' : 'redo')
    },
    { capture: true },
  )

  onMounted(async () => {
    const { path, anchor } = setup!
    await folder.open(path, { select: path })
    if (anchor) documents.open(path, { anchor })
    isReady.value = true
    // a pasta pode ser grande: ela chega depois do texto
    readOthers()
  })

  return { isReady }
}
