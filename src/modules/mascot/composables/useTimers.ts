import { onScopeDispose } from 'vue'

/** esperas que acabam junto com o componente. Um nome repetido troca a espera de antes */
export function useTimers() {
  const timers = new Map<string, ReturnType<typeof setTimeout>>()

  function stop(name: string) {
    clearTimeout(timers.get(name))
  }
  function later(name: string, delay: number, run: () => void) {
    stop(name)
    timers.set(name, setTimeout(run, delay))
  }
  onScopeDispose(() => timers.forEach(clearTimeout))

  return { later, stop }
}
