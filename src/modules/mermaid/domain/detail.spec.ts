// O que o Lauda propõe quando a pessoa pede para ver um objeto do C4 por dentro.
import { describe, expect, it } from 'vitest'
import { detailOf } from './detail'
import { parseDiagram, writeDiagram } from './diagram'
import { edgesOf } from './operations'

const CONTEXT = `C4Context
  Person(ana, "Cliente", $link="Pessoas.md")
  System(banco, "Banco
pela internet")
  System_Ext(mail, "E-mail")
  System(outro, "Sem ligação")
  Rel(ana, banco, "Usa")
  Rel(banco, mail, "Envia", "SMTP")
  Rel(ana, mail, "Lê")`

const detail = (source: string, id: string) => detailOf(parseDiagram(source), id)

describe('detailOf', () => {
  it('um sistema por dentro são os contêineres dele, com os vizinhos em volta', () => {
    const { title, source } = detail(CONTEXT, 'banco')!
    expect(title).toBe('Banco pela internet: contêineres')
    expect(source).toMatch(/^C4Container\n/)
    const inside = parseDiagram(source)
    expect(inside.groups.get('banco')).toMatchObject({ shape: 'System_Boundary' })
    const [part] = [...inside.members.get('banco')!]
    expect(inside.nodes.get(part)).toMatchObject({ shape: 'Container' })
    // só entra quem se liga ao sistema, com o link que já tinha
    expect([...inside.nodes.keys()]).toEqual(['ana', part, 'mail'])
    expect(source).toContain('$link="Pessoas.md"')
    expect(edgesOf(inside).map(({ from, to, label, technology }) => [from, to, label, technology])).toEqual([
      ['ana', part, 'Usa', ''],
      [part, 'mail', 'Envia', 'SMTP'],
    ])
    expect(writeDiagram(inside)).toBe(source)
  })

  it('um contêiner por dentro são os componentes, e um componente, as classes', () => {
    const container = detail('C4Container\n  ContainerDb(dados, "Dados")', 'dados')!
    expect(container.title).toBe('Dados: componentes')
    expect(container.source).toMatch(/^C4Component\n {2}Container_Boundary\(dados, "Dados"\) \{\n {4}Component\(/)
    const component = detail('C4Component\n  Component(api, "API")', 'api')!
    expect(component.title).toBe('API: classes')
    expect(parseDiagram(component.source)).toMatchObject({ kind: 'class' })
  })

  it.each([
    ['uma pessoa', CONTEXT, 'ana'],
    ['algo de fora', CONTEXT, 'mail'],
    ['um grupo', 'C4Context\n  System_Boundary(g, "G") {\n    System(a, "A")\n  }', 'g'],
    ['um objeto de outro tipo de diagrama', 'flowchart LR\n  a --> b', 'a'],
  ])('%s não se abre em partes', (_, source, id) => {
    expect(detail(source, id)).toBeNull()
  })
})
