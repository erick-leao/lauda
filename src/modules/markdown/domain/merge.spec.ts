import { describe, expect, it } from 'vitest'
import { joinEdits, mergeEdit } from './merge'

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

describe('juntar o que mudou dos dois lados', () => {
  const join = (base: string, mine: string, theirs: string) => joinEdits(base, mine, theirs)
  const clean = (content: string) => ({ content, hasConflict: false })

  it('fica com as mudanças dos dois, em qualquer ordem', () => {
    expect(join('a\nb\nc', 'A\nb\nc', 'a\nb\nC')).toEqual(clean('A\nb\nC'))
    expect(join('a\nb\nc', 'a\nb\nC', 'A\nb\nc')).toEqual(clean('A\nb\nC'))
  })

  it('não perde uma linha nova encostada na que mudou', () => {
    expect(join('a', 'A', 'a\n\nnova')).toEqual(clean('A\n\nnova'))
    expect(join('a', 'a\n\nnova', 'A')).toEqual(clean('A\n\nnova'))
    expect(join('a\nb', 'a\nB', 'a\nnova\nb')).toEqual(clean('a\nnova\nB'))
  })

  it('fica com as duas linhas novas no mesmo lugar', () => {
    expect(join('a\nb', 'a\ndaqui\nb', 'a\nde lá\nb')).toEqual(clean('a\nde lá\ndaqui\nb'))
  })

  it('nas mesmas linhas vale a mudança daqui, e avisa', () => {
    expect(join('a\nb\nc', 'a\ndaqui\nc', 'a\nde lá\nC')).toEqual({ content: 'a\ndaqui\nc', hasConflict: true })
  })

  it('casos sorteados: o que foi escrito aqui fica sempre, e o de lá só falta com aviso', () => {
    let seed = 11
    const random = (limit: number) => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) % limit
    const change = (lines: string[], prefix: string) => {
      const changed = [...lines]
      for (let k = 1 + random(3); k > 0; k--) {
        const isNew = random(2) === 0
        changed.splice(random(changed.length + 1), isNew ? 0 : 1, prefix + random(999))
      }
      return changed
    }
    const isMissing = (text: string, prefix: string, content: string) =>
      text.split('\n').some((line) => line.startsWith(prefix) && !content.split('\n').includes(line))
    for (let n = 0; n < 2000; n++) {
      const base = Array.from({ length: 1 + random(8) }, () => 'b' + random(6))
      const [mine, theirs] = [change(base, 'daqui').join('\n'), change(base, 'lá').join('\n')]
      const { content, hasConflict } = join(base.join('\n'), mine, theirs)
      expect(isMissing(mine, 'daqui', content)).toBe(false)
      if (!hasConflict) expect(isMissing(theirs, 'lá', content)).toBe(false)
    }
  })

  it('a mesma mudança dos dois lados entra uma vez só', () => {
    expect(join('a\nb', 'a\nB', 'a\nB')).toEqual(clean('a\nB'))
  })

  it('sem mudança de um dos lados, fica o outro', () => {
    expect(join('a\nb', 'a\nb', 'x\ny\nz')).toEqual(clean('x\ny\nz'))
    expect(join('a\nb', 'x', 'a\nb')).toEqual(clean('x'))
  })
})
