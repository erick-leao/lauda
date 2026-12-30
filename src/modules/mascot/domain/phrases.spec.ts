import { describe, expect, it } from 'vitest'
import { greetingFor, phraseAbout } from './phrases'

describe('as falas do Laudinho', () => {
  it('cumprimenta conforme a hora', () => {
    expect([4, 5, 11, 12, 17, 18, 23, 0].map(greetingFor)).toEqual([
      'evening',
      'morning',
      'morning',
      'afternoon',
      'afternoon',
      'evening',
      'evening',
      'evening',
    ])
  })

  it('não repete a mesma frase duas vezes seguidas', () => {
    let before = ''
    for (let i = 0; i < 60; i++) {
      const phrase = phraseAbout('task', 'sheet')
      expect(phrase).not.toBe(before)
      before = phrase
    }
  })

  it('cada versão só diz o que combina com ela', () => {
    const all = (version: 'sheet' | 'creature') =>
      Array.from({ length: 400 }, () => phraseAbout('anytime', version)).join('\n')
    expect(all('creature')).toContain('no rabo')
    expect(all('creature')).not.toContain('margem')
    expect(all('sheet')).toContain('margem')
    expect(all('sheet')).not.toContain('no rabo')
  })
})
