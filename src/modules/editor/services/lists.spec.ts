import { beforeEach, describe, expect, it } from 'vitest'
import { tidyLists } from './lists'
import { getCaret, placeCaret } from './selection'

let page: HTMLElement

beforeEach(() => {
  document.body.innerHTML = '<div class="doc"></div>'
  page = document.querySelector('.doc')!
})

describe('tidyLists', () => {
  it('tira a lista de dentro do parágrafo e dos elementos sem classe que o navegador criou', () => {
    page.innerHTML = '<div><span style="color: red"><ul><li>um</li></ul></span></div><p>fim</p>'
    const text = page.querySelector('li')!.firstChild!
    placeCaret(text, 1)
    tidyLists(page)
    expect(page.innerHTML).toBe('<ul><li>um</li></ul><p>fim</p>')
    expect(getCaret().anchorNode).toBe(text)
  })

  it('nunca tira a página nem a seção recolhível: foi assim que o documento já sumiu', () => {
    const html =
      '<ul><li>um</li></ul><details><summary>S</summary><div class="fbody"><ul><li>dois</li></ul></div></details>'
    page.innerHTML = html
    placeCaret(page.querySelector('li')!.firstChild!, 1)
    tidyLists(page)
    expect(page.isConnected).toBe(true)
    expect(page.innerHTML).toBe(html)
  })

  it('tira o item de dentro de outro e leva junto o que vinha depois', () => {
    page.innerHTML = '<ul><li>um</li><li>quatro</li></ul>'
    const inner = document.createElement('li')
    inner.textContent = 'dois'
    const after = document.createElement('ul')
    after.innerHTML = '<li>três</li>'
    page.querySelector('li')!.append(inner, after)
    placeCaret(inner.firstChild!, 0)
    tidyLists(page)
    expect(page.innerHTML).toBe('<ul><li>um</li><li>dois<ul><li>três</li></ul></li><li>quatro</li></ul>')
  })
})
