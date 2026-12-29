import { describe, expect, it } from 'vitest'
import { mergeEdit } from './merge'

describe('mergeEdit', () => {
  it.each([
    ['* a', '- a', '- a', '* a'],
    ['# T\n\n* a\n* b\n\nfim', '# T\n\n- a\n- b\n\nfim', '# T\n\n- a\n- b\n\nfim!', '# T\n\n* a\n* b\n\nfim!'],
    ['# T\n\n* a\n* b\n\nfim', '# T\n\n- a\n- b\n\nfim', '# T\n\n- a\n- bc\n\nfim', '# T\n\n- a\n- bc\n\nfim'],
    ['t\n\n* a\n', 't\n\n- a\n', 'novo\n\nt\n\n- a\n', 'novo\n\nt\n\n* a\n'],
    ['a\n\n* x\n\nb', 'a\n\n- x\n\nb', 'a\n\nb', 'a\n\nb'],
    ['um\ndois\n\n__n__', 'um dois\n\n**n**', 'um dois\n\n**n** z', 'um\ndois\n\n**n** z'],
  ])('só o trecho editado muda: %j', (original, normalized, edited, expected) => {
    expect(mergeEdit(original, normalized, edited)).toBe(expected)
  })

  it('casos sorteados: nada do que foi escrito se perde', () => {
    let seed = 7
    const random = (limit: number) => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) % limit
    const count = (lines: string[], line: string) => lines.filter((other) => other === line).length
    const change = (lines: string[], prefix: string) => {
      const changed = [...lines]
      for (let k = random(4); k >= 0; k--) {
        const at = random(changed.length + 1)
        const action = random(3)
        if (action === 0) changed.splice(at, 0, prefix + random(99))
        else if (action === 1) changed.splice(at, 1)
        else if (at < changed.length) changed[at] = prefix + random(99)
      }
      return changed
    }
    const problems: unknown[] = []
    for (let round = 0; round < 20000; round++) {
      const base = Array.from({ length: 3 + random(12) }, () => (random(4) ? 'l' + random(30) : ''))
      const normalized = base.join('\n')
      const original = change(base, 'a').join('\n')
      const editedLines = change(base, 'b')
      const edited = editedLines.join('\n')
      const merged = mergeEdit(original, normalized, edited).split('\n')
      const typed = new Set(editedLines.filter((line) => line.startsWith('b')))
      if (
        mergeEdit(original, normalized, normalized) !== original ||
        mergeEdit(normalized, normalized, edited) !== edited ||
        [...typed].some((line) => count(merged, line) < count(editedLines, line))
      )
        problems.push({ original, normalized, edited, merged })
    }
    expect(problems).toEqual([])
  })
})
