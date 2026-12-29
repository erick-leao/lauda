import { describe, expect, it } from 'vitest'
import { decorateLinks } from './decorations'

function decorated(html: string) {
  const visual = document.createElement('div')
  visual.innerHTML = html
  decorateLinks(visual, ({ url }) => url === 'Existe.md')
  return visual
}

describe('decorateLinks', () => {
  it('marca o link para fora e o que não leva a nada', () => {
    const [site, found, missing] = decorated(
      '<a href="https://exemplo.com">site</a><a href="Existe.md">um</a><a href="Falta.md">outro</a>',
    ).querySelectorAll('a')
    expect(site.className).toBe('ext')
    expect(site.title).toBe('https://exemplo.com')
    expect(found.className).toBe('')
    expect(missing.className).toBe('no')
  })

  it('não toca nos links dentro de um diagrama', () => {
    const html = '<figure><svg><a href="Falta.md" class="objeto"><text>Pedido</text></a></svg></figure>'
    expect(decorated(html).innerHTML).toBe(html)
  })
})
