import { onScopeDispose } from 'vue'

/** escuta um evento da janela enquanto o componente existir */
export function useWindowEvent<K extends keyof WindowEventMap>(
  name: K,
  handler: (e: WindowEventMap[K]) => void,
  options?: AddEventListenerOptions,
) {
  window.addEventListener(name, handler, options)
  onScopeDispose(() => window.removeEventListener(name, handler, options))
}
