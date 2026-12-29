import { describe, expect, it } from 'vitest'
import { moveOffset } from './caret-offset'

describe('o lugar do cursor quando o texto muda por fora', () => {
  const caretIn = (text: string) => text.indexOf('|')
  const move = (before: string, after: string) => {
    const offset = moveOffset(before.replace('|', ''), after, caretIn(before))
    return after.slice(0, offset) + '|' + after.slice(offset)
  }

  it('não muda se a mudança foi depois dele', () => {
    expect(move('um| dois', 'um dois três')).toBe('um| dois três')
  })

  it('acompanha o texto se a mudança foi antes', () => {
    expect(move('um dois| três', 'zero um dois três')).toBe('zero um dois| três')
    expect(move('zero um dois| três', 'um dois três')).toBe('um dois| três')
  })

  it('vai para o fim da parte que mudou se estava dentro dela', () => {
    expect(move('um do|is três', 'um 2 três')).toBe('um 2| três')
  })

  it('no fim do texto, continua no fim', () => {
    expect(move('um|', 'um dois')).toBe('um| dois')
    expect(move('um dois|', 'um')).toBe('um|')
  })
})
