// Os botões da janela, que o Lauda desenha no Windows e no Linux.
import { onScopeDispose, ref } from 'vue'
import { appWindow } from '@/services/native/window'

/** no Linux, a janela pode mudar de tamanho antes de dizer que está maximizada */
const LATE_ANSWER = 300

export function useWindowControls() {
  const { minimize, toggleMaximize, close } = appWindow
  const isMaximized = ref(false)
  let recheck: ReturnType<typeof setTimeout> | undefined

  async function update() {
    isMaximized.value = await appWindow.isMaximized()
  }

  const listening = appWindow.onResized(() => {
    update()
    clearTimeout(recheck)
    recheck = setTimeout(update, LATE_ANSWER)
  })
  onScopeDispose(async () => {
    clearTimeout(recheck)
    const stop = await listening
    stop?.()
  })
  update()

  return { isMaximized, minimize, toggleMaximize, close }
}
