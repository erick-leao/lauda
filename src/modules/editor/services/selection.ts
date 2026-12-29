// A seleção do navegador, com os nomes do que o editor precisa.
export const getCaret = () => window.getSelection()!

/** o elemento onde está o cursor */
export function elementAtCaret(): Element | null {
  const { anchorNode } = getCaret()
  return anchorNode && (anchorNode.nodeType === Node.TEXT_NODE ? anchorNode.parentElement : (anchorNode as Element))
}

export const placeCaret = (node: Node, offset = 0) => getCaret().collapse(node, offset)

export function select(range: Range) {
  const caret = getCaret()
  caret.removeAllRanges()
  caret.addRange(range)
}

export const selectContents = (node: Node) => getCaret().selectAllChildren(node)

export function placeCaretAtEnd(node: Node) {
  const range = document.createRange()
  range.selectNodeContents(node)
  range.collapse(false)
  select(range)
}

/** o texto que vem antes do cursor dentro do elemento */
export function textBeforeCaret(element: Element) {
  const { anchorNode, anchorOffset } = getCaret()
  const range = document.createRange()
  range.setStart(element, 0)
  range.setEnd(anchorNode!, anchorOffset)
  return range.toString()
}
