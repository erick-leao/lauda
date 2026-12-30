// O editor de diagramas lê o código, muda e escreve de volta: o que ele não mudou, e o que não entende, fica igual.
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { convertDiagram } from './convert'
import { parseDiagram, writeDiagram } from './diagram'
import { KINDS, kindOf } from './kinds'
import * as operations from './operations'
import { isEditable } from './read'

const EXAMPLES = 'src/assets/example'
const inDocuments = fs
  .readdirSync(EXAMPLES, { recursive: true, encoding: 'utf8' })
  .filter((file) => file.endsWith('.md'))
  .flatMap((file) => {
    const text = fs.readFileSync(path.join(EXAMPLES, file), 'utf8').replace(/\r\n/g, '\n')
    return [...text.matchAll(/```mermaid\n([\s\S]*?)\n```/g)].map((match, i) => [`${file} ${i + 1}`, match[1]])
  })
const templates = KINDS.map((kind) => [kind.name, kind.template])
const editable = [...templates, ...inDocuments].filter(([, source]) => isEditable(kindOf(source)))

const rewrite = (source: string) => writeDiagram(parseDiagram(source))

/** faz uma mudança e devolve o código */
function change(source: string, edit: (diagram: ReturnType<typeof parseDiagram>) => void) {
  const diagram = parseDiagram(source)
  edit(diagram)
  return writeDiagram(diagram)
}

describe('ida e volta', () => {
  it('os exemplos do app têm diagramas de todos os tipos com edição', () => {
    expect(new Set(editable.map(([, source]) => kindOf(source))).size).toBe(7)
  })

  it.each(editable)('%s: escrever de novo não muda mais nada', (_, source) => {
    const once = rewrite(source)
    expect(rewrite(once)).toBe(once)
    expect(kindOf(once)).toBe(kindOf(source))
  })

  it('guarda as linhas que não entende', () => {
    const source = 'flowchart LR\n  A --> B\n  classDef especial stroke-dasharray: 3\n  %% uma anotação'
    expect(rewrite(source)).toContain('classDef especial stroke-dasharray: 3')
    expect(rewrite(source)).toContain('%% uma anotação')
  })

  it('guarda as posições livres num comentário', () => {
    const source = 'flowchart LR\n  A --> B\n  %% layout A:10,20 B:200,20'
    expect(parseDiagram(source).positions).toEqual({ A: { x: 10, y: 20 }, B: { x: 200, y: 20 } })
    expect(rewrite(source)).toContain('%% layout A:10,20 B:200,20')
  })
})

describe('mudanças', () => {
  const FLOW = 'flowchart LR\n  A[Um] --> B[Dois]\n  B --> C[Três]'

  it('liga dois objetos', () => {
    expect(change(FLOW, (diagram) => operations.connect(diagram, 'C', 'A'))).toMatch(/C --> A/)
  })

  it('troca o texto de um objeto e mantém as ligações', () => {
    const changed = parseDiagram(change(FLOW, (diagram) => void operations.setText(diagram, 'B', 'Outro [nome]')))
    expect(changed.nodes.get('B')!.text).toBe('Outro [nome]')
    expect(operations.edgesOf(changed)).toHaveLength(2)
  })

  it('ao remover um objeto, tira também as ligações dele', () => {
    const changed = parseDiagram(change(FLOW, (diagram) => operations.removeNode(diagram, 'B')))
    expect([...changed.nodes.keys()]).toEqual(['A', 'C'])
    expect(operations.edgesOf(changed)).toHaveLength(0)
  })

  it('junta objetos num grupo e desfaz', () => {
    const grouped = change(FLOW, (diagram) => operations.createGroup(diagram, ['A', 'B'], 'Grupo'))
    const diagram = parseDiagram(grouped)
    const [id] = diagram.groups.keys()
    expect(diagram.parents.get('A')).toBe(id)
    const undone = parseDiagram(change(grouped, (again) => operations.ungroup(again, id)))
    expect(undone.groups.size).toBe(0)
    expect([...undone.nodes.keys()].sort()).toEqual(['A', 'B', 'C'])
  })
})

describe('convertDiagram', () => {
  const source = 'flowchart LR\n  A[Início] --> B[Fim]'

  it.each(KINDS.map((kind) => kind.id))('para %s: leva os textos e muda o tipo', (id) => {
    const converted = convertDiagram(source, id)
    expect(kindOf(converted)).toBe(id)
    expect(converted).toContain('Início')
    expect(converted).toContain('Fim')
  })

  it('de um diagrama vazio, começa pelo modelo', () => {
    expect(convertDiagram('flowchart LR', 'pie')).toBe(KINDS.find((kind) => kind.id === 'pie')!.template)
  })
})
