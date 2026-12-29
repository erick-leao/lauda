// Os botões da janela, que o Lauda desenha no Windows e no Linux.
import { appWindow } from '@/services/native/window'

export function useWindowControls() {
  const { minimize, toggleMaximize, close } = appWindow
  return { minimize, toggleMaximize, close }
}
