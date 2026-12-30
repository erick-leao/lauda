import { describe, expect, it } from 'vitest'
import { diagramLinksOf, rewriteDiagramLinks } from './links'

const upper = (source: string) => rewriteDiagramLinks(source, (url) => url.toUpperCase())

describe('rewriteDiagramLinks', () => {
  it.each([
    ['clique', 'flowchart LR\n  A[a.md] --> B\n  click A "a.md" "Abre a.md"', 'click A "A.MD" "Abre a.md"'],
    ['clique com href', 'flowchart LR\n  click A href "a.md" _blank', 'click A href "A.MD" _blank'],
    ['duas instruções na linha', 'flowchart LR\n  A; click A "a.md"', 'A; click A "A.MD"'],
    ['imagem', 'flowchart LR\n  A@{ img: "a.png", label: "a.png" }', '@{ img: "A.PNG", label: "a.png" }'],
    ['função, que não é endereço', 'flowchart LR\n  click A abrir "a.md"', 'click A abrir "a.md"'],
  ])('%s', (_, source, expected) => {
    expect(upper(source)).toContain(expected)
  })
})

describe('diagramLinksOf', () => {
  it.each([
    ['fluxograma, sem as imagens', 'flowchart LR\n  A@{ img: "a.png" }\n  click A href "a.md" "Abre b.md"', ['a.md']],
    ['classes', 'classDiagram\n  class A\n  link A "a.md"', ['a.md']],
    [
      'C4, com o link de um grupo',
      'C4Context\n  System_Boundary(g, "G", $link="g.md") {\n  System(a, "A", $link="#a")\n  }',
      ['g.md', '#a'],
    ],
    ['sem links', 'C4Context\n  System(a, "a.md")', []],
  ])('%s', (_, source, urls) => {
    expect(diagramLinksOf(source)).toEqual(urls)
  })
})
