import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Character } from './character'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

function open({ isCalm = false } = {}) {
  const buddy = new Character(document.createElementNS('http://www.w3.org/2000/svg', 'svg'), { isCalm })
  buddy.stay('up')
  vi.advanceTimersByTime(3000)
  return buddy
}
const shake = (buddy: Character, times: number) => {
  for (let i = 0; i < times; i++) {
    buddy.drag(i % 2 ? 500 : -400, -200)
    vi.advanceTimersByTime(120)
  }
}

describe('o Laudinho', () => {
  it('parado, não gasta quadros', () => {
    const buddy = open()
    expect(vi.getTimerCount()).toBe(0)
    buddy.hop()
    buddy.cheer()
    expect(vi.getTimerCount()).toBeGreaterThan(0)
    vi.advanceTimersByTime(6000)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('dormindo, ronca algumas vezes e fica quieto', () => {
    const buddy = open()
    buddy.sleep()
    vi.advanceTimersByTime(30_000)
    expect([vi.getTimerCount(), buddy.isAsleep, buddy.now.eyes]).toEqual([0, true, 0])
    buddy.rouse()
    vi.advanceTimersByTime(3000)
    expect([vi.getTimerCount(), buddy.isAsleep, buddy.now.eyes]).toEqual([0, false, 1])
  })

  it('pendurado pela mão, vai atrás dela; solto, cai no lugar', () => {
    const buddy = open()
    buddy.grab(100, 90)
    buddy.drag(400, -300)
    vi.advanceTimersByTime(4000)
    // pendurado, o corpo fica embaixo da mão
    expect(buddy.x).toBeGreaterThan(250)
    expect(buddy.y).toBeLessThan(-250)
    expect(buddy.drop(0, -300)).toBe(false)
    vi.advanceTimersByTime(4000)
    expect([buddy.x, buddy.y, vi.getTimerCount()]).toEqual([0, 0, 0])
  })

  it('sacudido, fica tonto', () => {
    const buddy = open()
    buddy.grab(100, 90)
    shake(buddy, 14)
    expect(buddy.drop(0, 0)).toBe(true)
    expect(buddy.mood).toBe('dizzy')
    vi.advanceTimersByTime(4000)
    expect(buddy.mood).toBe('calm')
  })

  it('no suave, não pula', () => {
    const buddy = open({ isCalm: true })
    buddy.hop()
    vi.advanceTimersByTime(50)
    expect(buddy.hopHeight).toBe(0)
  })
})
