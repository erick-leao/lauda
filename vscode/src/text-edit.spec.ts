import { describe, expect, it } from 'vitest'
import { smallestChange, withLineEnding } from './text-edit'

const apply = (before: string, after: string) => {
  const change = smallestChange(before, after)
  return change ? before.slice(0, change.start) + change.text + before.slice(change.end) : before
}

describe('o menor trecho que muda', () => {
  it('é só a palavra trocada', () => {
    expect(smallestChange('um dois três', 'um 2 três')).toEqual({ start: 3, end: 7, text: '2' })
  })

  it('não existe quando os textos são iguais', () => {
    expect(smallestChange('igual', 'igual')).toBeNull()
  })

  it.each([
    ['', 'novo'],
    ['tudo', ''],
    ['aaa', 'aaaa'],
    ['a\nb\nc', 'a\nc'],
    ['fim', 'fim\n'],
  ])('leva %j a %j', (before, after) => {
    expect(apply(before, after)).toBe(after)
    expect(apply(after, before)).toBe(before)
  })

  it('não corta um emoji ao meio', () => {
    // 😀 e 😁 começam com a mesma metade; 😀 e 🐀 terminam com a mesma
    for (const other of ['😁', '🐀', '🈀']) {
      const change = smallestChange('a😀b', `a${other}b`)!
      expect(change).toEqual({ start: 1, end: 3, text: other })
    }
  })

  it('não separa uma quebra de linha do Windows', () => {
    expect(smallestChange('a\r\nb', 'a\r\n\r\nb')).toEqual({ start: 3, end: 3, text: '\r\n' })
    expect(smallestChange('a\r\n\r\nb', 'ab')).toEqual({ start: 1, end: 5, text: '' })
    expect(apply('a\r\nb', 'ab')).toBe('ab')
  })
})

it('usa a quebra de linha do arquivo, qualquer que seja a que veio', () => {
  expect(withLineEnding('a\r\nb\nc', '\r\n')).toBe('a\r\nb\r\nc')
  expect(withLineEnding('a\r\nb\nc', '\n')).toBe('a\nb\nc')
})
