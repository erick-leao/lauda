import { describe, expect, it } from 'vitest'
import { rewriteLinks } from './rewrite-links'

const upper = (markdown: string) =>
  rewriteLinks(markdown, {
    url: (url) => url.toUpperCase(),
    wiki: (name, label) => (name === 'fica' ? null : `[[${name.toUpperCase()}${label ? '|' + label : ''}]]`),
  })

describe('rewriteLinks', () => {
  it.each([
    ['link', 'veja [a](a.md#b) e [c](c.md).', 'veja [a](A.MD#B) e [c](C.MD).'],
    ['imagem', '![a.png](a.png)', '![a.png](A.PNG)'],
    ['imagem com link', '[![a](a.png)](b.md)', '[![a](A.PNG)](B.MD)'],
    ['endereço entre <>', '[a](<dia 2.md>)', '[a](<DIA 2.MD>)'],
    ['com título', '[a](b.md "c.md")', '[a](B.MD "c.md")'],
    ['referência', '[a]: b.md\n[^1]: b.md', '[a]: B.MD\n[^1]: b.md'],
    [
      'HTML',
      '<img width="9" src="a.png"> <a href="b.md">b.md</a>',
      '<img width="9" src="A.PNG"> <a href="B.MD">b.md</a>',
    ],
    ['pelo nome', '[[a]], [[b#c|d]] e [[fica]]', '[[A]], [[B#C|d]] e [[fica]]'],
    ['numa tabela', '| [[a\\|b]] | [c](c.md) |', '| [[A\\|b]] | [c](C.MD) |'],
  ])('troca o endereço: %s', (_, before, after) => {
    expect(upper(before)).toBe(after)
  })

  it.each([
    ['código na linha', '`[a](a.md)`'],
    ['bloco de código', '```md\n[a](a.md)\n```'],
    ['bloco sem fim', '```\n[a](a.md)'],
    ['bloco recuado', '- x\n\n  ```\n  [a](a.md)\n  ```'],
    ['bloco com ~~~', '~~~\n[[a]]\n~~~'],
    ['comentário', '<!-- [a](a.md)\n[[a]] -->'],
    ['imagem pelo nome', '![[a.png]]'],
    ['texto comum', 'a.md (a.md) [a.md]'],
  ])('não mexe em %s', (_, markdown) => {
    expect(upper(markdown)).toBe(markdown)
  })

  it('volta a trocar depois do código', () => {
    expect(upper('```\n[a](a.md)\n```\n[b](b.md)\n\n```\n[c](c.md)\n```\n`x` [d](d.md)')).toBe(
      '```\n[a](a.md)\n```\n[b](B.MD)\n\n```\n[c](c.md)\n```\n`x` [d](D.MD)',
    )
  })

  it('num diagrama, só o que abre ao clicar e as imagens', () => {
    const diagram = (url: string) => '```mermaid\nflowchart LR\n  A[a.md]\n  click A "' + url + '"\n```\n'
    expect(upper(diagram('a.md'))).toBe(diagram('A.MD'))
  })
})
