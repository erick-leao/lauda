import { describe, expect, it } from 'vitest'
import { isHatDue, isLongPause } from './invitation'

const DAY = 86_400_000
const since = Date.UTC(2027, 0, 1)

describe('o chapéu', () => {
  it('espera duas semanas para aparecer a quem acabou de chegar', () => {
    expect(isHatDue({ since }, since + 13 * DAY)).toBe(false)
    expect(isHatDue({ since }, since + 14 * DAY)).toBe(true)
  })

  it('depois de visto, só volta em três meses', () => {
    const seen = since + 20 * DAY
    expect(isHatDue({ since, seen }, seen + 89 * DAY)).toBe(false)
    expect(isHatDue({ since, seen }, seen + 90 * DAY)).toBe(true)
  })

  it('com o relógio do computador atrasado, não aparece antes da hora', () => {
    expect(isHatDue({ since }, since - 300 * DAY)).toBe(false)
    expect(isHatDue({ since, seen: since }, since - 300 * DAY)).toBe(false)
  })

  it('uma olhada em outra janela não é uma pausa', () => {
    expect([isLongPause(20_000), isLongPause(119_000), isLongPause(120_000)]).toEqual([false, false, true])
  })
})
