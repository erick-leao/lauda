// Os comentários não aparecem no modo Visual, e o navegador os joga fora ao juntar dois parágrafos ou trocar um bloco.
// Como a pessoa não vê o que perdeu, eles voltam para o lugar.
import { HIDDEN, TEXT_BLOCKS } from './blocks'
import { getCaret, placeCaret } from './selection'

interface Held {
  element: HTMLElement
  isBlock: boolean
  isBeforeCaret: boolean
  /** quantas letras há entre o comentário e o fim do bloco dele */
  lettersAfter: number
}

const hiddenIn = (visual: HTMLElement) => [...visual.querySelectorAll<HTMLElement>(HIDDEN)]

function lettersAfter(element: HTMLElement) {
  const range = document.createRange()
  range.setStartAfter(element)
  range.setEndAfter((element.closest(TEXT_BLOCKS) ?? element).lastChild ?? element)
  return range.toString().length
}

/**
 * Guarda os comentários antes de uma mudança e devolve a função que repõe os que sumiram com ela.
 * @param isDeletion o que está dentro da seleção vai embora de propósito
 */
export function holdComments(visual: HTMLElement, { isDeletion = false } = {}): () => void {
  const { rangeCount, isCollapsed } = getCaret()
  const elements = rangeCount ? hiddenIn(visual) : []
  if (!elements.length) return () => {}
  const caret = getCaret().getRangeAt(0).cloneRange()
  const held = elements
    .filter((element) => !isDeletion || isCollapsed || !caret.intersectsNode(element))
    .map((element): Held => {
      const isBlock = element.nodeName === 'DIV'
      return {
        element,
        isBlock,
        isBeforeCaret: caret.comparePoint(element, 0) <= 0,
        lettersAfter: isBlock ? 0 : lettersAfter(element),
      }
    })
  return () => restore(visual, held)
}

function restore(visual: HTMLElement, held: Held[]) {
  const lost = held.filter(({ element }) => !visual.contains(element))
  // o navegador às vezes põe uma cópia no lugar
  const known = new Set(held.map(({ element }) => element))
  const copies = hiddenIn(visual).filter((element) => !known.has(element))
  for (const { dataset } of copies) {
    const index = lost.findIndex(({ element }) => element.dataset.src === dataset.src)
    if (index >= 0) lost.splice(index, 1)
  }
  if (lost.length) putBack(visual, lost)
}

function putBack(visual: HTMLElement, lost: Held[]) {
  const { anchorNode, anchorOffset } = getCaret()
  if (!anchorNode || !visual.contains(anchorNode) || anchorNode === visual) {
    visual.append(...lost.map(({ element }) => element))
    return
  }
  const element = anchorNode instanceof Element ? anchorNode : anchorNode.parentElement!
  const container = element.closest('.fbody') ?? visual
  // ao desfazer uma lista, o texto pode ficar solto no documento, fora de qualquer bloco
  let last = [...container.childNodes].find((child) => child.contains(anchorNode))!
  const nearest = element.closest(TEXT_BLOCKS)
  const block = nearest && last.contains(nearest) ? nearest : last
  const caret = getCaret().getRangeAt(0).cloneRange()

  for (const comment of lost) {
    if (comment.isBlock) {
      last.after(comment.element)
      last = comment.element
    } else if (comment.isBeforeCaret) caret.insertNode(comment.element)
    else insertBeforeLastLetters(block, comment)
  }
  if (anchorNode.isConnected) placeCaret(anchorNode, Math.min(anchorOffset, lengthOf(anchorNode)))
}

const lengthOf = (node: Node) => (node.nodeType === Node.TEXT_NODE ? node.nodeValue!.length : node.childNodes.length)

/** o fim do bloco não mudou: é por ele que se acha o lugar */
function insertBeforeLastLetters(block: ChildNode, { element, lettersAfter }: Held) {
  const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT)
  const texts = block instanceof Text ? [block] : []
  while (walker.nextNode()) texts.push(walker.currentNode as Text)
  let left = lettersAfter
  for (const text of texts.reverse()) {
    if (left <= text.length) {
      const code = text.parentElement!.closest('code')
      if (code) {
        code.after(element)
        return
      }
      const place = document.createRange()
      place.setStart(text, text.length - left)
      place.insertNode(element)
      return
    }
    left -= text.length
  }
  if (block instanceof Element) block.prepend(element)
  else block.after(element)
}
