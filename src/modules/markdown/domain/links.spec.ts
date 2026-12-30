import { describe, expect, it } from 'vitest'
import { documentLinksOf, headingsOf, plainText } from './links'

describe('headingsOf', () => {
  it('acha os títulos de nível 1 a 3, com o texto sem marcas e a linha', () => {
    expect(headingsOf('# Um **forte**\n\ntexto\n\n### Três\n\n#### Quatro')).toEqual([
      { level: 1, text: 'Um forte', line: 0 },
      { level: 3, text: 'Três', line: 4 },
    ])
  })

  it('ignora o que está em código ou comentário, sem perder a conta das linhas', () => {
    expect(headingsOf('```\n# não\n```\n<!--\n# nem este\n-->\n## Sim')).toEqual([{ level: 2, text: 'Sim', line: 6 }])
  })
})

describe('documentLinksOf', () => {
  it('acha os links para documentos, sem imagens, sites, código e comentários', () => {
    const markdown =
      '[a](A.md) [[B]] [[C|nome]] ![img](i.png) [site](https://x.y) `[d](D.md)` <!-- [e](E.md) -->\n\n```\n[f](F.md)\n```'
    expect(documentLinksOf(markdown)).toEqual([{ url: 'A.md' }, { wiki: 'B' }, { wiki: 'C' }])
  })

  it('acha também os dos objetos de um diagrama, menos os de sites', () => {
    const markdown = [
      '[a](A.md)',
      '```mermaid\nC4Context\n  System(b, "B", $link="B.md#telas")\n  System(s, "S", $link="https://x.y")\n```',
      '```mermaid\nflowchart LR\n  click A "C.md"\n```',
      '```\nclick A "D.md"\n```',
    ].join('\n\n')
    expect(documentLinksOf(markdown)).toEqual([{ url: 'A.md' }, { url: 'B.md#telas' }, { url: 'C.md' }])
  })
})

describe('plainText', () => {
  it('tira as marcas e deixa o que se lê', () => {
    expect(plainText('**a** [b](c.md) [[d|e]] <kbd>f</kbd><!-- g -->[^1]')).toBe('a b e f')
  })
})
