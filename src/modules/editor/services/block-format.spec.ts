import { beforeEach, describe, expect, it } from 'vitest'
import { quoteBlocks, renameBlocks, unwrapQuote, wrapLooseText } from './block-format'
import { getCaret } from './selection'

let page: HTMLElement

function show(html: string) {
  page.innerHTML = html
}

/** o texto na página, para pôr o cursor nele */
function textNode(text: string) {
  const walker = document.createTreeWalker(page, NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) if (walker.currentNode.nodeValue!.includes(text)) return walker.currentNode
  throw new Error('não achei ' + text)
}

const select = (from: string, to = from) =>
  getCaret().setBaseAndExtent(textNode(from), 1, textNode(to), from === to ? 1 : 2)

beforeEach(() => {
  document.body.innerHTML = '<div class="doc"></div>'
  page = document.querySelector('.doc')!
})

describe('renameBlocks', () => {
  it('troca o parágrafo inteiro, com o negrito e a fórmula, e o cursor não sai do lugar', () => {
    show('<p>a <b>forte</b> <span class="fx" contenteditable="false">x</span> fim</p><p>outro</p>')
    select('forte')
    expect(renameBlocks(page, 'H2')).toBe(true)
    expect(page.innerHTML).toBe(
      '<h2>a <b>forte</b> <span class="fx" contenteditable="false">x</span> fim</h2><p>outro</p>',
    )
    expect(getCaret().anchorNode!.nodeValue).toBe('forte')
    expect(getCaret().anchorOffset).toBe(1)
  })

  it('cada parágrafo escolhido vira o seu título', () => {
    show('<p>um</p><p>dois</p><p>três</p>')
    select('um', 'dois')
    renameBlocks(page, 'H3')
    expect(page.innerHTML).toBe('<h3>um</h3><h3>dois</h3><p>três</p>')
  })

  it('não mexe em listas nem em tabelas', () => {
    show('<ul><li>item</li></ul>')
    select('item')
    expect(renameBlocks(page, 'H1')).toBe(false)
    expect(page.innerHTML).toBe('<ul><li>item</li></ul>')
  })
})

describe('citação', () => {
  it('junta os parágrafos seguidos numa citação só e desfaz igual', () => {
    show('<p>um</p><p><b>dois</b></p><p>três</p>')
    select('um', 'dois')
    quoteBlocks(page)
    expect(page.innerHTML).toBe('<blockquote><p>um</p><p><b>dois</b></p></blockquote><p>três</p>')
    unwrapQuote(page.querySelector('blockquote')!)
    expect(page.innerHTML).toBe('<p>um</p><p><b>dois</b></p><p>três</p>')
  })

  it('ao desfazer, mantém as linhas, o negrito e a lista', () => {
    show('<blockquote><b>um</b><br>dois<ul><li>item</li></ul></blockquote>')
    select('dois')
    unwrapQuote(page.querySelector('blockquote')!)
    expect(page.innerHTML).toBe('<p><b>um</b><br>dois</p><ul><li>item</li></ul>')
  })
})

describe('wrapLooseText', () => {
  it('põe em parágrafos o que ficou solto ao sair da lista', () => {
    show('<ul><li>a</li></ul>um <b>dois</b><br>três<p>fim</p>')
    select('dois')
    wrapLooseText(page)
    expect(page.innerHTML).toBe('<ul><li>a</li></ul><p>um <b>dois</b></p><p>três</p><p>fim</p>')
    expect(getCaret().anchorNode!.nodeValue).toBe('dois')
  })
})
