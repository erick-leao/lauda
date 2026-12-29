// Só muda no arquivo o que foi editado: o resto fica como a pessoa escreveu, mesmo que o editor escrevesse diferente.

/** um trecho diferente: as linhas [fromA, toA) de um lado são as linhas [fromB, toB) do outro */
type Change = [fromA: number, toA: number, fromB: number, toB: number]

/** até este tamanho (linhas × linhas) a comparação é exata; acima, usa as linhas que aparecem uma vez só */
const EXACT_LIMIT = 250_000

/** as linhas únicas dos dois lados que estão na mesma ordem */
function uniqueMatches(a: string[], b: string[], a0: number, a1: number, b0: number, b1: number) {
  const inB = new Map<string, number>()
  for (let j = b0; j < b1; j++) inB.set(b[j], inB.has(b[j]) ? -1 : j)
  const timesInA = new Map<string, number>()
  for (let i = a0; i < a1; i++) timesInA.set(a[i], (timesInA.get(a[i]) || 0) + 1)
  const matches: [number, number][] = []
  for (let i = a0; i < a1; i++) {
    const j = inB.get(a[i]) ?? -1
    if (j >= 0 && timesInA.get(a[i]) === 1 && (!matches.length || j > matches[matches.length - 1][1]))
      matches.push([i, j])
  }
  return matches
}

/** a maior sequência comum entre os dois trechos, por programação dinâmica */
function exactChanges(a: string[], b: string[], a0: number, a1: number, b0: number, b1: number) {
  const height = a1 - a0
  const width = b1 - b0
  const stride = width + 1
  const lengths = new Uint32Array((height + 1) * stride)
  for (let i = height - 1; i >= 0; i--)
    for (let j = width - 1; j >= 0; j--)
      lengths[i * stride + j] =
        a[a0 + i] === b[b0 + j]
          ? lengths[(i + 1) * stride + j + 1] + 1
          : Math.max(lengths[(i + 1) * stride + j], lengths[i * stride + j + 1])

  const changes: Change[] = []
  let i = 0
  let j = 0
  let lastI = 0
  let lastJ = 0
  const cut = () => {
    if (i > lastI || j > lastJ) changes.push([a0 + lastI, a0 + i, b0 + lastJ, b0 + j])
  }
  while (i < height && j < width) {
    if (a[a0 + i] === b[b0 + j]) {
      cut()
      lastI = ++i
      lastJ = ++j
    } else if (lengths[(i + 1) * stride + j] >= lengths[i * stride + j + 1]) i++
    else j++
  }
  i = height
  j = width
  cut()
  return changes
}

function diffLines(a: string[], b: string[]): Change[] {
  const changes: Change[] = []
  const compare = (a0: number, a1: number, b0: number, b1: number) => {
    while (a0 < a1 && b0 < b1 && a[a0] === b[b0]) {
      a0++
      b0++
    }
    while (a1 > a0 && b1 > b0 && a[a1 - 1] === b[b1 - 1]) {
      a1--
      b1--
    }
    if (a0 === a1 && b0 === b1) return
    if (a0 === a1 || b0 === b1) {
      changes.push([a0, a1, b0, b1])
      return
    }
    if ((a1 - a0) * (b1 - b0) <= EXACT_LIMIT) {
      changes.push(...exactChanges(a, b, a0, a1, b0, b1))
      return
    }
    const matches = uniqueMatches(a, b, a0, a1, b0, b1)
    if (!matches.length) {
      changes.push([a0, a1, b0, b1])
      return
    }
    let fromA = a0
    let fromB = b0
    for (const [i, j] of matches) {
      compare(fromA, i, fromB, j)
      fromA = i + 1
      fromB = j + 1
    }
    compare(fromA, a1, fromB, b1)
  }
  compare(0, a.length, 0, b.length)
  return changes
}

/** as duas mudanças mexem no mesmo lugar ou em lugares encostados */
const touches = (p: number[], q: number[]) =>
  (p[0] < q[1] && q[0] < p[1]) || ((p[0] === p[1] || q[0] === q[1]) && p[0] <= q[1] && q[0] <= p[1])

/**
 * @param original o texto como está no arquivo
 * @param normalized o mesmo texto como o editor escreveria
 * @param edited o que o editor escreveu depois da edição
 */
export function mergeEdit(original: string, normalized: string, edited: string): string {
  if (original === normalized) return edited
  if (normalized === edited) return original

  const base = normalized.split('\n')
  const originalLines = original.split('\n')
  const editedLines = edited.split('\n')
  /** o que o editor escreveria diferente do arquivo */
  const styling = diffLines(base, originalLines)
  /** o que a pessoa mudou */
  const edits = diffLines(base, editedLines)

  const out: string[] = []
  let line = 0
  let s = 0
  let e = 0
  /** quantas linhas o texto editado já cresceu em relação à base */
  let shift = 0
  const copyBaseUntil = (end: number) => {
    while (line < end) out.push(base[line++])
  }

  while (s < styling.length || e < edits.length) {
    const style = styling[s]
    const edit = edits[e]
    const together = style && edit && touches(style, edit)
    if (style && !together && (!edit || style[0] <= edit[0])) {
      copyBaseUntil(style[0])
      out.push(...originalLines.slice(style[2], style[3]))
      line = style[1]
      s++
      continue
    }
    if (edit && !together) {
      copyBaseUntil(edit[0])
      out.push(...editedLines.slice(edit[2], edit[3]))
      line = edit[1]
      shift = edit[3] - edit[1]
      e++
      continue
    }
    // no mesmo lugar vale a edição, com tudo o que encosta nela
    const start = Math.min(style[0], edit[0])
    let end = Math.max(style[1], edit[1])
    let shiftAfter = edit[3] - edit[1]
    s++
    e++
    for (let grew = true; grew;) {
      grew = false
      while (s < styling.length && touches(styling[s], [start, end])) {
        end = Math.max(end, styling[s++][1])
        grew = true
      }
      while (e < edits.length && touches(edits[e], [start, end])) {
        end = Math.max(end, edits[e][1])
        shiftAfter = edits[e][3] - edits[e][1]
        e++
        grew = true
      }
    }
    copyBaseUntil(start)
    out.push(...editedLines.slice(start + shift, end + shiftAfter))
    line = end
    shift = shiftAfter
  }
  copyBaseUntil(base.length)
  return out.join('\n')
}

/** as duas mudanças mexem nas mesmas linhas; só encostar não conta */
const overlaps = (p: number[], q: number[]) => p[0] < q[1] && q[0] < p[1]

/**
 * Junta o que duas pessoas, ou dois programas, mudaram no mesmo texto ao mesmo tempo. Ficam as mudanças dos dois; onde
 * mexeram nas mesmas linhas vale a daqui, e `hasConflict` avisa.
 * @param base o último texto em que os dois concordavam
 */
export function joinEdits(base: string, mine: string, theirs: string): { content: string; hasConflict: boolean } {
  const lines = base.split('\n')
  const sideOf = (text: string) => {
    const own = text.split('\n')
    /** shift: quantas linhas este lado já cresceu em relação à base */
    return { own, changes: diffLines(lines, own), shift: 0 }
  }
  const here = sideOf(mine)
  const there = sideOf(theirs)
  const out: string[] = []
  let line = 0
  let hasConflict = false

  /** quem muda primeiro; no mesmo ponto, uma linha nova entra antes do que foi trocado, e a de lá antes da daqui */
  const isFirst = (a?: Change, b?: Change) => !!a && (!b || a[0] < b[0] || (a[0] === b[0] && a[1] <= b[1]))

  while (here.changes.length || there.changes.length) {
    const first = isFirst(there.changes[0], here.changes[0]) ? there : here
    const area = first.changes[0].slice(0, 2)
    const [start] = area
    const before = [here.shift, there.shift]
    const changed = new Set<typeof here>()
    const take = (side: typeof here) => {
      const [, toA, , toB] = side.changes.shift()!
      area[1] = Math.max(area[1], toA)
      side.shift = toB - toA
      changed.add(side)
    }
    take(first)
    for (let grew = true; grew;) {
      grew = false
      for (const side of [here, there])
        while (side.changes.length && overlaps(side.changes[0], area)) {
          take(side)
          grew = true
        }
    }
    const [, end] = area
    const areaOf = (side: typeof here, shift: number) => side.own.slice(start + shift, end + side.shift)
    const winner = changed.has(here) ? areaOf(here, before[0]) : areaOf(there, before[1])
    if (changed.size === 2 && winner.join('\n') !== areaOf(there, before[1]).join('\n')) hasConflict = true
    out.push(...lines.slice(line, start), ...winner)
    line = end
  }
  out.push(...lines.slice(line))
  return { content: out.join('\n'), hasConflict }
}
