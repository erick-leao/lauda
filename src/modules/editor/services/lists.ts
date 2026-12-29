// Listas no modo Visual: conserta o que cada navegador deixa fora do lugar depois de um comando de lista.
import { getCaret, keepSelection, placeCaret, textBeforeCaret } from './selection'

export const removeCheckboxes = (list: Element) =>
  list.querySelectorAll(':scope>li>input').forEach((box) => box.remove())

/** parágrafo, ou elemento sem classe que o navegador criou; a página e a seção recolhível têm classe */
const isWrapper = (element: Element) =>
  element.nodeName === 'P' || (/^(SPAN|DIV)$/.test(element.nodeName) && !element.className)

const unwrap = (element: Element) => element.replaceWith(...element.childNodes)

/** tira a lista de dentro de parágrafos e o item de dentro de outro: no Markdown a lista é um bloco próprio */
export function tidyLists(visual: HTMLElement) {
  keepSelection(() => {
    visual.querySelectorAll('span[style]:not([class])').forEach((span) => {
      if (!span.closest('figure,.fx')) unwrap(span)
    })
    visual.querySelectorAll('ul,ol').forEach((list) => {
      while (list.parentElement !== visual && !list.closest('figure') && isWrapper(list.parentElement!))
        unwrap(list.parentElement!)
    })
    for (const item of [...visual.querySelectorAll('li>li')].reverse()) {
      const parent = item.parentElement!
      // o que vinha depois continua abaixo dele
      while (item.nextSibling) item.append(item.nextSibling)
      parent.after(item)
    }
  })
}

/** o comando de lista leva o cursor para o começo do item em alguns navegadores: volta para onde estava */
export function keepCaretInText(blockAtCaret: () => Element | null, change: () => void) {
  const { isCollapsed, anchorNode, anchorOffset } = getCaret()
  const before = blockAtCaret()
  const length = before && isCollapsed ? textBeforeCaret(before).length : 0
  const text = anchorNode?.nodeValue
  change()
  const after = blockAtCaret()
  if (!after || textBeforeCaret(after).length >= length) return
  // o navegador pode ter feito uma cópia do texto: vale a que diz o mesmo
  const copies = text ? textsOf(after).filter((node) => node.data === text) : []
  if (copies.length === 1) placeCaret(copies[0], anchorOffset)
  else placeCaretAfterText(after, length)
}

function textsOf(element: Element) {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
  const texts: Text[] = []
  while (walker.nextNode()) texts.push(walker.currentNode as Text)
  return texts
}

function placeCaretAfterText(element: Element, length: number) {
  let rest = length
  for (const text of textsOf(element)) {
    if (rest <= text.length) return placeCaret(text, rest)
    rest -= text.length
  }
}
