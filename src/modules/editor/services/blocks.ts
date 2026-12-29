// Os blocos do documento no modo Visual: parágrafos, títulos, listas, tabelas e figuras dentro de .doc.
import { elementFrom, elementOf, emptyParagraph } from '@/utils/dom'
import { getCaret, placeCaret } from './selection'

export const TEXT_BLOCKS = 'li,h1,h2,h3,h4,h5,h6,p,blockquote,td,th,figcaption,summary,div'
const BLOCKS = TEXT_BLOCKS + ',pre'

export const isIn = (element: Element | null, selector: string) => !!element?.closest(selector)

/** o bloco onde está o cursor; null se ele não está num bloco do documento */
export function blockAtCaret(visual: HTMLElement | null): HTMLElement | null {
  const { rangeCount, anchorNode } = getCaret()
  if (!visual || !rangeCount || !anchorNode || !visual.contains(anchorNode) || anchorNode === visual) return null
  const block = elementOf(anchorNode).closest<HTMLElement>(BLOCKS)
  return block && block !== visual && visual.contains(block) ? block : null
}

/** as notas de rodapé, sempre no fim do documento */
export const notesOf = (visual: HTMLElement) => visual.querySelector<HTMLElement>(':scope>.fns')

/** o último bloco antes das notas */
export function lastBlockOf(visual: HTMLElement): Element {
  const notes = notesOf(visual)
  return (notes ? notes.previousElementSibling : visual.lastElementChild) || visual
}

const isClosedBlock = (element: Element) =>
  /^(FIGURE|TABLE|PRE|HR|BLOCKQUOTE|DETAILS)$/.test(element.nodeName) || element.className === 'cm'

/** depois de uma tabela ou figura não há onde pôr o cursor: garante um parágrafo no fim */
function ensureLastParagraph(container: Element, before: Element | null = null) {
  const last = before ? before.previousElementSibling : container.lastElementChild
  if (!last || isClosedBlock(last)) container.insertBefore(emptyParagraph(), before)
}

export function ensureParagraphs(visual: HTMLElement) {
  ensureLastParagraph(visual, notesOf(visual))
  visual.querySelectorAll('.fbody').forEach((body) => ensureLastParagraph(body))
}

/** põe o cursor no começo do texto seguinte, criando um parágrafo se for preciso */
export function moveCaretAfter(element: Element) {
  let next = element.nextElementSibling
  if (!next || next.className === 'fns' || !/^(P|H\d)$/.test(next.nodeName)) {
    next = emptyParagraph()
    element.after(next)
  }
  placeCaret(next)
}

/** insere um bloco onde está o cursor, no lugar do parágrafo se ele estiver vazio */
export function insertBlock<T extends HTMLElement = HTMLElement>(visual: HTMLElement, html: string): T {
  const block = elementFrom<T>(html)
  const { anchorNode } = getCaret()
  const isInside = !!anchorNode && visual.contains(anchorNode)
  const container = (isInside && elementOf(anchorNode).closest('.fbody')) || visual
  const current = isInside ? [...container.children].find((child) => child.contains(anchorNode)) : undefined
  const notes = notesOf(visual)
  const isEmptyParagraph =
    current && /^(P|DIV)$/.test(current.nodeName) && !current.textContent!.trim() && !current.querySelector('img')

  if (!current || current === notes) visual.insertBefore(block, notes)
  else if (isEmptyParagraph) current.replaceWith(block)
  else current.after(block)
  return block
}

/** troca o bloco por um parágrafo vazio com o cursor nele */
export function replaceWithParagraph(element: Element) {
  const paragraph = emptyParagraph()
  element.replaceWith(paragraph)
  placeCaret(paragraph)
  return paragraph
}
