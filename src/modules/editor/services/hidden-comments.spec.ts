import { htmlToMarkdown, markdownToHtml } from '@/modules/markdown'
import { beforeEach, describe, expect, it } from 'vitest'
import { holdComments } from './hidden-comments'
import { getCaret, placeCaret } from './selection'

let page: HTMLElement

function show(markdown: string) {
  document.body.innerHTML = `<div class="doc">${markdownToHtml(markdown)}</div>`
  page = document.querySelector('.doc')!
}

beforeEach(() => show(''))

describe('holdComments', () => {
  it('repõe no lugar o comentário que o navegador jogou fora com a mudança', () => {
    show('antes <!-- x --> depois\n')
    placeCaret(page.querySelector('p')!.firstChild!, 2)
    const putBack = holdComments(page)
    page.querySelector('.cm')!.remove()
    putBack()
    expect(htmlToMarkdown(page)).toBe('antes <!-- x --> depois\n')
  })

  it('repõe o comentário de bloco depois do bloco do cursor', () => {
    show('um\n\n<!-- x -->\n\ndois\n')
    placeCaret(page.querySelector('p')!.firstChild!, 2)
    const putBack = holdComments(page)
    page.querySelector('.cm')!.remove()
    putBack()
    expect(htmlToMarkdown(page)).toBe('um\n\n<!-- x -->\n\ndois\n')
  })

  it('não faz nada se todos continuam lá', () => {
    show('um <!-- x --> dois\n')
    placeCaret(page.querySelector('p')!.firstChild!, 1)
    const html = page.innerHTML
    holdComments(page)()
    expect(page.innerHTML).toBe(html)
  })

  it('o que a pessoa apagou com a seleção vai embora', () => {
    show('um <!-- x --> dois\n')
    const paragraph = page.querySelector('p')!
    getCaret().setBaseAndExtent(paragraph.firstChild!, 0, paragraph.lastChild!, 2)
    const putBack = holdComments(page, { isDeletion: true })
    page.querySelector('.cm')!.remove()
    putBack()
    expect(page.querySelector('.cm')).toBeNull()
  })
})
