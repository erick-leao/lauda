// O lugar do cursor contado em letras, para ele voltar depois que o documento é refeito.
import { getCaret, placeCaret } from './selection'

/** os textos do documento, sem o que há dentro das figuras */
function textsOf(visual: HTMLElement): Text[] {
  const walker = document.createTreeWalker(visual, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, (node) => {
    if (node.nodeName === 'FIGURE') return NodeFilter.FILTER_REJECT
    return node.nodeType === Node.TEXT_NODE ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP
  })
  const texts: Text[] = []
  while (walker.nextNode()) texts.push(walker.currentNode as Text)
  return texts
}

export const textOf = (visual: HTMLElement) =>
  textsOf(visual)
    .map((text) => text.nodeValue)
    .join('')

/** quantas letras há antes do cursor, sem contar as figuras */
export function caretOffset(visual: HTMLElement) {
  const { anchorNode, anchorOffset } = getCaret()
  if (!anchorNode || !visual.contains(anchorNode)) return 0
  const range = document.createRange()
  range.setStart(visual, 0)
  range.setEnd(anchorNode, anchorOffset)
  const before = range.cloneContents()
  before.querySelectorAll('figure').forEach((figure) => figure.remove())
  return before.textContent!.length
}

/** onde termina, no texto novo, a parte que mudou */
export function endOfChange(before: string, after: string) {
  let same = 0
  while (
    same < before.length &&
    same < after.length &&
    before[before.length - 1 - same] === after[after.length - 1 - same]
  )
    same++
  return after.length - same
}

/** onde fica, no texto novo, uma posição do texto de antes */
export function moveOffset(before: string, after: string, offset: number) {
  let same = 0
  while (same < offset && same < after.length && before[same] === after[same]) same++
  if (same === offset) return offset
  const end = endOfChange(before, after)
  const wasAfterChange = before.length - offset <= after.length - end
  return wasAfterChange ? Math.max(0, after.length - (before.length - offset)) : end
}

export function placeCaretAt(visual: HTMLElement, offset: number) {
  let left = offset
  for (const text of textsOf(visual)) {
    if (left <= text.length) {
      placeCaret(text, left)
      return
    }
    left -= text.length
  }
}

/** guarda o lugar do cursor; a função que volta o põe de novo, depois que o documento foi refeito */
export function keepCaret(visual: HTMLElement) {
  const before = textOf(visual)
  const offset = caretOffset(visual)
  return () => placeCaretAt(visual, moveOffset(before, textOf(visual), offset))
}
