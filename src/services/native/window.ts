import { getCurrentWindow } from '@tauri-apps/api/window'
import { isDesktop } from './client'

const current = isDesktop ? getCurrentWindow() : null

export const appWindow = {
  minimize: () => current?.minimize(),
  toggleMaximize: () => current?.toggleMaximize(),
  close: () => current?.close(),
  /** fecha sem perguntar de novo */
  destroy: () => current?.destroy(),
  startDragging: () => current?.startDragging(),
  setTitle(title: string) {
    if (current) current.setTitle(title)
    else document.title = title
  },
  isMaximized: async () => (await current?.isMaximized()) ?? false,
  /** o tamanho mudou, por qualquer caminho: botão, atalho do sistema ou arrastar até a borda */
  onResized: (handler: () => void) => current?.onResized(handler),
  isFullscreen: async () => (await current?.isFullscreen()) ?? false,
  /** a pessoa pediu para fechar: quem recebe pode segurar com preventDefault() */
  onCloseRequested: (handler: (e: { preventDefault: () => void }) => void | Promise<void>) =>
    current?.onCloseRequested(handler),
}
