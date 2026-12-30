// O C4 escreve cada objeto como uma instrução, com os valores pela ordem ou pelo nome.
import { describe, expect, it } from 'vitest'
import type { Diagram } from '../types/mermaid.types'
import { convertDiagram } from './convert'
import { parseDiagram, writeDiagram } from './diagram'
import { rewriteDiagramLinks } from './links'
import * as operations from './operations'

const BANK = `C4Container
  title Banco pela internet
  Person(ana, "Cliente", "Uma pessoa com conta")
  System_Boundary(banco, "Banco") {
    Container(web, "Site", "Vue", "Mostra o saldo", $link="Site.md#telas")
    ContainerDb(dados, "Dados", "Postgres")
  }
  System_Ext(mail, "E-mail")
  Rel(ana, web, "Usa", "HTTPS")
  BiRel(web, dados, "Consulta")
  Rel(web, mail, "Envia", "SMTP")
  UpdateElementStyle(web, $bgColor="#DCE9FB", $borderColor="#5B93E0")
  UpdateRelStyle(ana, web, $lineColor="#5B93E0", $offsetX="10")
  UpdateLayoutConfig($c4ShapeInRow="3", $c4BoundaryInRow="1")`

const rewrite = (source: string) => writeDiagram(parseDiagram(source))

/** faz uma mudança e devolve o código */
function change(source: string, edit: (diagram: Diagram) => void) {
  const diagram = parseDiagram(source)
  edit(diagram)
  return writeDiagram(diagram)
}

describe('leitura do C4', () => {
  const diagram = parseDiagram(BANK)

  it('separa nome, tecnologia, descrição e link', () => {
    expect(diagram.nodes.get('web')).toMatchObject({
      shape: 'Container',
      text: 'Site',
      technology: 'Vue',
      description: 'Mostra o saldo',
    })
    expect(diagram.items).toContainEqual({ type: 'click', id: 'web', url: 'Site.md#telas', tip: '' })
    expect(diagram.nodes.get('ana')).toMatchObject({ technology: '', description: 'Uma pessoa com conta' })
  })

  it('sabe em que grupo cada objeto está', () => {
    expect(diagram.groups.get('banco')).toMatchObject({ title: 'Banco', shape: 'System_Boundary' })
    expect(diagram.parents.get('web')).toBe('banco')
    expect([...diagram.members.get('banco')!]).toEqual(['web', 'dados'])
    expect(diagram.parents.has('mail')).toBe(false)
  })

  it('lê as ligações com o que UpdateRelStyle muda nelas', () => {
    const [first, second] = operations.edgesOf(diagram)
    expect(first).toMatchObject({ from: 'ana', to: 'web', label: 'Usa', technology: 'HTTPS', operator: 'Rel' })
    expect(operations.edgeColorOf(diagram, 0)).toBe('#5B93E0')
    expect(second.operator).toBe('BiRel')
  })

  it.each([
    ['valores pela ordem', 'System(a, "A", "faz", "icone", "etiqueta", "b.md")', 'b.md'],
    ['chave na linha de baixo', 'System_Boundary(g, "G")\n{\n  System(a, "A", $link="b.md") }', 'b.md'],
    ['texto em duas linhas', 'System(a, "A", "uma\ncoisa", $link="b.md")', 'b.md'],
    ['parênteses, vírgulas e chaves no texto', 'System(a, "A (b), {c}", $link="b.md")', 'b.md'],
  ])('%s', (_, body, url) => {
    const read = parseDiagram('C4Context\n' + body)
    expect([...read.nodes.keys()]).toEqual(['a'])
    expect(read.items).toContainEqual({ type: 'click', id: 'a', url, tip: '' })
  })
})

describe('escrita do C4', () => {
  it('um diagrama já arrumado volta igual', () => {
    expect(rewrite(BANK)).toBe(
      BANK.replace(
        /( {2}UpdateRelStyle.*)\n( {2}UpdateLayoutConfig.*)$/,
        (_, relation, layout) => layout + '\n' + relation,
      ),
    )
  })

  it.each([
    ['System(a, "A", "", "", "", "b.md")', 'System(a, "A", $link="b.md")'],
    ['Container(a, "A", "", "faz")', 'Container(a, "A", "", "faz")'],
    ['Person(a, "A", $techn="x")', 'Person(a, "A", $techn="x")'],
    ['Deployment_Node(n, "N", "Linux", "guarda") {\nSystem(a, "A")\n}', 'Deployment_Node(n, "N", "Linux", "guarda") {'],
    ['System(a, "A")\nSystem(b, "B")\nRelIndex(2, a, b, "vai")', 'RelIndex(2, a, b, "vai")'],
    ['System(a, "diz #quot;oi#quot;<br/>aqui")', 'System(a, "diz #quot;oi#quot;<br/>aqui")'],
    ['System(a, "A")\nUpdateElementStyle(a, "red", $shadowing="true")', '$bgColor="red", $shadowing="true"'],
    ['System(a, "A")\nRel(a, a)', '  Rel(a, a)'],
  ])('%s', (body, expected) => {
    const once = rewrite('C4Context\n' + body)
    expect(once).toContain(expected)
    expect(rewrite(once)).toBe(once)
  })

  it('guarda o que não entende e a descrição para leitores de tela', () => {
    const source = 'C4Context\n  %% nota\n  accDescr {\n  System(x, "não é um objeto")\n  }\n  System(a, "A")'
    expect(rewrite(source)).toBe(source)
    expect([...parseDiagram(source).nodes.keys()]).toEqual(['a'])
  })

  it('sem nenhum objeto, deixa uma instrução para o Mermaid ainda desenhar', () => {
    expect(change('C4Context\n  System(a, "A")', (diagram) => operations.removeNode(diagram, 'a'))).toContain(
      'UpdateLayoutConfig(',
    )
  })
})

describe('mudanças no C4', () => {
  it('um objeto novo entra depois dos objetos e antes das ligações', () => {
    const changed = change(BANK, (diagram) => void operations.addNode(diagram, 'System'))
    expect(changed).toMatch(/System_Ext\(mail.*\n {2}System\(sistema, "Sistema"\)\n {2}Rel\(ana/)
  })

  it('um grupo que fica vazio sai junto com as ligações dele', () => {
    const source = BANK.replace('Rel(web, mail', 'Rel(mail, banco, "avisa")\n  Rel(web, mail')
    const changed = change(source, (diagram) => {
      operations.removeNode(diagram, 'web')
      operations.moveToGroup(diagram, 'dados', null)
    })
    expect(changed).not.toContain('banco')
    expect(changed).toContain('  ContainerDb(dados, "Dados", "Postgres")')
  })

  it('mudar um objeto de grupo não mexe nas ligações', () => {
    const changed = change(BANK, (diagram) => operations.moveToGroup(diagram, 'mail', 'banco'))
    expect(changed).toMatch(/ContainerDb.*\n {4}System_Ext\(mail, "E-mail"\)\n {2}\}/)
    expect(operations.edgesOf(parseDiagram(changed))).toHaveLength(3)
  })

  it('agrupa com o tipo de grupo do nível', () => {
    expect(change(BANK, (diagram) => void operations.createGroup(diagram, ['ana', 'mail'], 'Fora'))).toMatch(
      /System_Boundary\(grupo1, "Fora"\) \{\n {4}Person\(ana.*\n {4}System_Ext\(mail/,
    )
  })

  it('um objeto que muda de grupo continua escrito uma vez só', () => {
    const changed = change(BANK, (diagram) => {
      operations.createGroup(diagram, ['ana', 'web'], 'Novo')
      operations.moveToGroup(diagram, 'ana', null)
      operations.moveToGroup(diagram, 'mail', 'banco')
    })
    for (const id of ['ana', 'web', 'dados', 'mail'])
      expect(changed.match(new RegExp(`(?<!Rel|Style)\\(${id}, "`, 'g'))).toHaveLength(1)
  })

  it('ligar de novo na mesma direção devolve a ligação que já existe', () => {
    const diagram = parseDiagram(BANK)
    expect(operations.connect(diagram, 'ana', 'web')).toBe(0)
    expect(operations.connect(diagram, 'web', 'ana')).toBe(3)
  })

  it('inverter uma ligação que tem volta muda só o lado da seta', () => {
    const source = 'C4Context\n  System(a, "A")\n  System(b, "B")\n  Rel(a, b, "vai")\n  Rel(b, a, "volta")'
    expect(change(source, (diagram) => operations.flipEdge(diagram, 0))).toContain('Rel_Back(a, b, "vai")')
    expect(change(BANK, (diagram) => operations.flipEdge(diagram, 0))).toContain('Rel(web, ana, "Usa", "HTTPS")')
  })

  it('a cor não tira o que mais houver no estilo', () => {
    const source = 'C4Context\n  System(a, "A")\n  UpdateElementStyle(a, $bgColor="red", $shadowing="true")'
    const cleared = change(source, (diagram) => operations.setColor(diagram, 'a', null))
    expect(cleared).toContain('UpdateElementStyle(a, $shadowing="true")')
    expect(change(BANK, (diagram) => operations.setEdgeColor(diagram, 0, null))).toContain(
      'UpdateRelStyle(ana, web, $offsetX="10")',
    )
  })

  it('troca objetos de lugar na linha e diz quantos cabem nela', () => {
    const swapped = change(BANK, (diagram) => void operations.shiftInRow(diagram, 'dados', -1))
    expect(swapped).toMatch(/ContainerDb\(dados.*\n {4}Container\(web/)
    expect(operations.shiftInRow(parseDiagram(BANK), 'dados', 1)).toBe(false)
    expect(operations.objectsPerRow(parseDiagram(BANK))).toBe(3)
    expect(change(BANK, (diagram) => operations.setObjectsPerRow(diagram, 5))).toContain(
      '$c4ShapeInRow="5", $c4BoundaryInRow="1"',
    )
  })

  it('externo é uma parte da palavra', () => {
    expect(change(BANK, (diagram) => operations.setExternal(diagram, 'dados', true))).toContain('ContainerDb_Ext(dados')
    expect(change(BANK, (diagram) => operations.setExternal(diagram, 'mail', false))).toContain('  System(mail')
  })
})

describe('links do C4', () => {
  it.each([
    ['System(a, "A", $link="b.md")', 'System(a, "A", $link="B.MD")'],
    ['System(a, "A", "", "", "", "b.md")', 'System(a, "A", "", "", "", "B.MD")'],
    [
      'System_Boundary(g, "G", $link="b.md") { System(a, "A", $link="c.md") }',
      '$link="B.MD") { System(a, "A", $link="C.MD")',
    ],
    ['System(a, "cita System(x, y)", $link="b.md")', '"cita System(x, y)", $link="B.MD"'],
    ['%% System(a, "A", $link="b.md")', '%% System(a, "A", $link="b.md")'],
  ])('%s', (line, expected) => {
    expect(rewriteDiagramLinks('C4Context\n  ' + line, (url) => url.toUpperCase())).toContain(expected)
  })
})

describe('troca de tipo', () => {
  it('leva os formatos que existem dos dois lados', () => {
    const flow = convertDiagram(BANK, 'flow')
    expect(flow).toContain('[(Dados)]')
    expect(convertDiagram(flow, 'c4')).toContain('SystemDb(Dados, "Dados")')
    expect(convertDiagram(BANK, 'seq')).toContain('actor Cliente')
  })
})
