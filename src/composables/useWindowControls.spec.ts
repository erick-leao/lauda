import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'
import { useWindowControls } from './useWindowControls'

/** a janela do sistema, de mentira */
const system = vi.hoisted(() => ({ isMaximized: false, resized: null as (() => void) | null }))

vi.mock('@/services/native/window', () => ({
  appWindow: {
    isMaximized: async () => system.isMaximized,
    onResized: async (handler: () => void) => {
      system.resized = handler
      return () => (system.resized = null)
    },
  },
}))

const start = () => {
  const scope = effectScope()
  return { scope, controls: scope.run(useWindowControls)! }
}

describe('botões da janela', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    Object.assign(system, { isMaximized: false, resized: null })
  })
  afterEach(() => vi.useRealTimers())

  it('já começa sabendo se a janela está maximizada', async () => {
    system.isMaximized = true
    const { controls } = start()
    await vi.advanceTimersByTimeAsync(0)
    expect(controls.isMaximized.value).toBe(true)
  })

  it('acompanha a janela, maximizada por qualquer caminho', async () => {
    const { controls } = start()
    system.isMaximized = true
    system.resized!()
    await vi.advanceTimersByTimeAsync(0)
    expect(controls.isMaximized.value).toBe(true)
    system.isMaximized = false
    system.resized!()
    await vi.advanceTimersByTimeAsync(0)
    expect(controls.isMaximized.value).toBe(false)
  })

  it('percebe quando o sistema só avisa depois de mudar o tamanho', async () => {
    const { controls } = start()
    system.resized!()
    await vi.advanceTimersByTimeAsync(50)
    system.isMaximized = true
    await vi.advanceTimersByTimeAsync(1000)
    expect(controls.isMaximized.value).toBe(true)
  })

  it('para de escutar quando os botões saem da tela', async () => {
    const { scope } = start()
    scope.stop()
    await vi.advanceTimersByTimeAsync(0)
    expect(system.resized).toBeNull()
  })
})
