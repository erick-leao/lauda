// As escolhas da barra de menus do Mac. Os atalhos com ⌘ chegam antes à página, então aqui basta repetir a tecla.
import { dictionary } from '@/config/i18n'
import { isMac } from '@/config/platform'
import { invoke, isDesktop, onNativeEvent } from '@/services/native/client'
import { useAppStore } from '@/stores/app.store'
import { useFolderStore } from '../stores/folder.store'
import { useFolderCommands } from './useFolderCommands'

type MenuItem = 'novo' | 'pasta' | 'arquivo' | 'salvar' | 'pdf' | 'inicio' | 'buscar' | 'desfazer' | 'refazer'

/** diz se ninguém tratou a tecla */
const press = (target: Element | null, key: string, shiftKey = false) =>
  !!target?.dispatchEvent(
    new KeyboardEvent('keydown', { key, shiftKey, metaKey: true, bubbles: true, cancelable: true }),
  )

const findEditor = () => document.querySelector('.doc, .src textarea')

export function useMacMenu() {
  if (!isDesktop || !isMac) return
  const app = useAppStore()
  const folder = useFolderStore()
  const { openFolder, openFile, newDocument } = useFolderCommands()

  function undo(isRedo: boolean) {
    const focused = document.activeElement === document.body ? null : document.activeElement
    if (!press(focused ?? findEditor(), 'z', isRedo)) return
    if (focused && /^(INPUT|TEXTAREA)$/.test(focused.nodeName)) document.execCommand(isRedo ? 'redo' : 'undo')
    else if (!app.isHomeOpen && !app.openDiagram) press(findEditor(), 'z', isRedo)
  }

  const actions: Record<MenuItem, () => void> = {
    novo: newDocument,
    pasta: openFolder,
    arquivo: openFile,
    salvar: () => folder.flush(),
    pdf: () => press(document.querySelector('.app'), 'p'),
    inicio: () => {
      if (!app.openDiagram) app.goHome()
    },
    buscar: () => {
      if (!app.isHomeOpen) press(document.querySelector('.app'), 'k')
    },
    desfazer: () => undo(false),
    refazer: () => undo(true),
  }

  invoke('idioma', { textos: dictionary })
  onNativeEvent<MenuItem>('menu', (item) => actions[item]?.())
}
