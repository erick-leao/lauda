import { describe, expect, it } from 'vitest'
import { rewriteDiagramLinks } from './links'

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
