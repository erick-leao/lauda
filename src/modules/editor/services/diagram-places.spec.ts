import { describe, expect, it } from 'vitest'
import { appendDiagram, diagramAt, diagramHeadingsOf } from './diagram-places'

const figure = (source: string) => '```mermaid\n' + source + '\n```\n'

const DOCUMENT = [
  '# Banco',
  figure('C4Context'),
  '## Banco: contêineres',
  'Um texto.',
  figure('C4Container'),
  '### Dados',
  figure('C4Component'),
  figure('classDiagram'),
  '## Notas',
  '```js\n// nada para ver\n```',
].join('\n\n')

describe('o lugar de um diagrama', () => {
  it('cada um se chama como a parte em que está', () => {
    expect(diagramHeadingsOf(DOCUMENT)).toEqual(['Banco', 'Banco: contêineres', 'Dados', 'Dados'])
    expect(diagramHeadingsOf(figure('C4Context'))).toEqual([undefined])
  })

  it.each([
    ['o documento todo', undefined, 0],
    ['uma parte', 'banco-contêineres', 1],
    ['uma parte dentro de outra', 'dados', 2],
    ['uma parte sem diagrama', 'notas', -1],
    ['uma parte que não existe', 'sumiu', -1],
  ])('%s', (_, anchor, index) => {
    expect(diagramAt(DOCUMENT, anchor)).toBe(index)
  })

  it('sem nenhum diagrama não há para onde ir', () => {
    expect(diagramAt('# Nada')).toBe(-1)
  })
})

describe('appendDiagram', () => {
  it.each([
    ['sem linha no fim', '# Banco', '# Banco\n\n## Site\n\n'],
    ['com uma linha no fim', '# Banco\n', '# Banco\n\n## Site\n\n'],
    ['com linhas de sobra', '# Banco\n\n\n', '# Banco\n\n\n## Site\n\n'],
    ['um documento vazio', '', '## Site\n\n'],
  ])('%s, o que já estava escrito não muda', (_, content, before) => {
    expect(appendDiagram(content, 'Site', 'C4Component\n')).toEqual({
      content: before + figure('C4Component'),
      url: '#site',
    })
  })

  it('o endereço novo leva ao diagrama novo, mesmo com um título repetido', () => {
    const once = appendDiagram(DOCUMENT, 'Banco: contêineres', 'C4Container')
    expect(once.url).toBe('#banco-contêineres-2')
    const twice = appendDiagram(once.content, 'Banco: contêineres', 'C4Container')
    expect(twice.url).toBe('#banco-contêineres-3')
    expect(diagramAt(twice.content, once.url.slice(1))).toBe(4)
    expect(diagramAt(twice.content, twice.url.slice(1))).toBe(5)
  })
})
