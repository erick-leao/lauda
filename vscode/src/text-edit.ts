// O que muda entre dois textos, para mexer no arquivo só onde a pessoa mexeu.

export interface TextChange {
  start: number
  end: number
  text: string
}

/** a posição cai no meio de um emoji ou de uma quebra de linha do Windows, que não se separam */
const isInsidePair = (text: string, at: number) =>
  /^(?:[\ud800-\udbff][\udc00-\udfff]|\r\n)$/.test(text.slice(Math.max(0, at - 1), at + 1))

/** o menor trecho que leva um texto ao outro; null se são iguais */
export function smallestChange(before: string, after: string): TextChange | null {
  if (before === after) return null
  const shortest = Math.min(before.length, after.length)
  let start = 0
  while (start < shortest && before[start] === after[start]) start++
  while (isInsidePair(before, start) || isInsidePair(after, start)) start--

  let same = 0
  while (same < shortest - start && before[before.length - 1 - same] === after[after.length - 1 - same]) same++
  while (same && (isInsidePair(before, before.length - same) || isInsidePair(after, after.length - same))) same--
  return { start, end: before.length - same, text: after.slice(start, after.length - same) }
}

/** o mesmo texto, com as quebras de linha todas iguais */
export const plain = (text: string) => text.replace(/\r\n?/g, '\n')
export const withLineEnding = (text: string, lineEnding: string) => plain(text).replace(/\n/g, lineEnding)
