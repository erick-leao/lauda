import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createTypingSteps } from './typing-steps'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

describe('os passos do desfazer no VS Code', () => {
  const start = () => {
    const steps = createTypingSteps(500)
    steps.onFirst('o')
    return steps
  }

  it('a primeira letra não é parada quando a frase continua', () => {
    const steps = start()
    vi.advanceTimersByTime(100)
    steps.onTyping()
    expect(steps.isMiddle('o')).toBe(true)
    expect(steps.isMiddle('oi')).toBe(false)
  })

  it('é parada quando a pessoa escreveu só ela', () => {
    const steps = start()
    vi.advanceTimersByTime(800)
    steps.onTyping()
    expect(steps.isMiddle('o')).toBe(false)
  })

  it('é parada quando foi salva', () => {
    const steps = start()
    steps.onSaved()
    steps.onTyping()
    expect(steps.isMiddle('o')).toBe(false)
  })
})
