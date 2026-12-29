// Muda o tipo dos parágrafos sem tocar no que está escrito neles.
// O formatBlock do navegador não serve: no WebKit ele parte o parágrafo onde há uma fórmula ou uma nota, e em todos
// junta vários parágrafos num título só.
import { emptyParagraph } from '@/utils/dom'
import { nextBlock } from './blocks'
import { getCaret, isSelected, keepSelection } from './selection'

const PLAIN_BLOCK = 'p,h1,h2,h3,h4,h5,h6'

const containersOf = (visual: HTMLElement) => [visual, ...visual.querySelectorAll('.fbody')]

/** os parágrafos e títulos escolhidos, fora de listas, citações e tabelas; nenhum se o cursor não está em um */
function selectedPlainBlocks(visual: HTMLElement) {
  const { anchorNode } = getCaret()
  const blocks = containersOf(visual)
    .flatMap((container) => [...container.children])
    .filter((child) => child.matches(PLAIN_BLOCK) && isSelected(child))
  return blocks.some((child) => child.contains(anchorNode)) ? blocks : []
}

function moveContent(from: Element, tag: string) {
  const element = document.createElement(tag)
  element.append(...from.childNodes)
  return element
}

/** troca o tipo dos parágrafos e títulos escolhidos; devolve false se o cursor não está em um */
export function renameBlocks(visual: HTMLElement, tag: string) {
  const blocks = selectedPlainBlocks(visual)
  keepSelection(() => {
    const renamed = blocks.map((block) => {
      const element = moveContent(block, tag)
      block.replaceWith(element)
      return element
    })
    return renamed[0]
  })
  return blocks.length > 0
}

/** põe os parágrafos escolhidos numa citação, juntos se estão um depois do outro */
export function quoteBlocks(visual: HTMLElement) {
  const blocks = selectedPlainBlocks(visual)
  keepSelection(() => {
    const quotes: Element[] = []
    for (const block of blocks) {
      let quote = quotes.at(-1)
      if (!quote || nextBlock(quote) !== block) {
        quote = document.createElement('blockquote')
        block.before(quote)
        quotes.push(quote)
      }
      quote.append(moveContent(block, 'p'))
      block.remove()
    }
    return quotes[0]?.firstElementChild
  })
  return blocks.length > 0
}

const BLOCK_ELEMENT = /^(P|DIV|H\d|UL|OL|TABLE|PRE|HR|FIGURE|BLOCKQUOTE|DETAILS|SECTION)$/

/** põe em parágrafos o texto que está solto entre os blocos */
function groupLooseContent(container: Element, { splitAtBreaks }: { splitAtBreaks: boolean }) {
  let paragraph: HTMLElement | null = null
  for (const node of [...container.childNodes]) {
    if (BLOCK_ELEMENT.test(node.nodeName)) {
      paragraph = null
      continue
    }
    if (!paragraph) {
      if (!node.textContent!.trim() && node.nodeName !== 'BR') continue
      paragraph = document.createElement('p')
      node.before(paragraph)
    }
    paragraph.append(node)
    if (splitAtBreaks && node.nodeName === 'BR') {
      if (paragraph.childNodes.length > 1) node.remove()
      paragraph = null
    }
  }
}

/** ao tirar um item da lista, o navegador deixa o texto solto no documento, com uma quebra entre um item e outro */
export function wrapLooseText(visual: HTMLElement) {
  keepSelection(() =>
    containersOf(visual).forEach((container) => groupLooseContent(container, { splitAtBreaks: true })),
  )
}

/** desfaz a citação ou o aviso: o que estava dentro volta ao documento, com as linhas e o negrito */
export function unwrapQuote(quote: HTMLElement) {
  keepSelection(() => {
    groupLooseContent(quote, { splitAtBreaks: false })
    if (!quote.firstElementChild) quote.append(emptyParagraph())
    const first = quote.firstElementChild!
    quote.replaceWith(...quote.childNodes)
    return first
  })
}
