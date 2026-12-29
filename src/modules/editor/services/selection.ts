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

/** o elemento tem o cursor ou algum texto escolhido */
export function isSelected(element: Element) {
  const { rangeCount, isCollapsed } = getCaret()
  if (!rangeCount) return false
  const range = getCaret().getRangeAt(0)
  if (!range.intersectsNode(element)) return false
  if (isCollapsed || !element.textContent) return true
  const part = document.createRange()
  part.selectNodeContents(element)
  if (element.contains(range.startContainer)) part.setStart(range.startContainer, range.startOffset)
  if (element.contains(range.endContainer)) part.setEnd(range.endContainer, range.endOffset)
  return part.toString() !== ''
}

type Point = [node: Node, offset: number]

/** o mesmo ponto, dito a partir do texto ou do elemento mais de dentro: ele continua valendo se o bloco for trocado */
function deepest(node: Node, offset: number): Point {
  while (node.childNodes.length) {
    const child = node.childNodes[offset]
    if (child) [node, offset] = [child, 0]
    else {
      node = node.lastChild!
      offset = node.nodeType === Node.TEXT_NODE ? node.nodeValue!.length : node.childNodes.length
    }
  }
  return [node, offset]
}

/** faz a mudança e devolve a seleção aos mesmos textos; se não der, põe o cursor no elemento que a mudança devolve */
export function keepSelection(change: () => Element | undefined | null | void) {
  const { anchorNode, anchorOffset, focusNode, focusOffset } = getCaret()
  if (!anchorNode || !focusNode) {
    change()
    return
  }
  const anchor = deepest(anchorNode, anchorOffset)
  const focus = deepest(focusNode, focusOffset)
  const fallback = change()
  if (anchor[0].isConnected && focus[0].isConnected) getCaret().setBaseAndExtent(...anchor, ...focus)
  else if (fallback) placeCaret(fallback)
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
