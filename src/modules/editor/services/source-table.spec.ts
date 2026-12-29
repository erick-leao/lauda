import { describe, expect, it } from 'vitest'
import type { TableAction } from '../types/editor.types'
import { diagramSourceOf, fenceAt, replaceDiagramSource } from './source-fences'
import { applySourceTableAction, sourceTableAt } from './source-table'

const TABLE = '| a | b |\n| --- | ---: |\n| 1 | 2 |\n| 3 | 4 |'
const SOURCE = `# T\n\n${TABLE}\n\nfim\n`

function applyAt(text: string, action: TableAction) {
  const field = document.createElement('textarea')
  document.body.replaceChildren(field)
  field.value = SOURCE
  field.setSelectionRange(SOURCE.indexOf(text), SOURCE.indexOf(text))
  applySourceTableAction(field, action)
  return field
}

describe('sourceTableAt', () => {
  it('diz a célula do cursor', () => {
    expect(sourceTableAt(SOURCE, SOURCE.indexOf('4'))).toMatchObject({ row: 2, column: 1, from: 2, to: 5 })
    expect(sourceTableAt(SOURCE, SOURCE.indexOf('a |'))).toMatchObject({ row: 0, column: 0 })
  })

  it('fora de uma tabela, null', () => {
    expect(sourceTableAt(SOURCE, 0)).toBeNull()
    expect(sourceTableAt('a | b\nc', 1)).toBeNull()
  })
})

describe('applySourceTableAction', () => {
  it.each<[TableAction, string, string]>([
    ['row-below', '1 |', '| a | b |\n| --- | ---: |\n| 1 | 2 |\n|  |  |\n| 3 | 4 |'],
    ['row-remove', '3 |', '| a | b |\n| --- | ---: |\n| 1 | 2 |'],
    ['row-remove', 'a |', '| 1 | 2 |\n| --- | ---: |\n| 3 | 4 |'],
    ['column-right', '2 |', '| a | b |  |\n| --- | ---: | --- |\n| 1 | 2 |  |\n| 3 | 4 |  |'],
    ['column-remove', '1 |', '| b |\n| ---: |\n| 2 |\n| 4 |'],
    ['table-remove', '1 |', ''],
  ])('%s em %j', (action, at, expected) => {
    expect(applyAt(at, action).value).toBe(SOURCE.replace(TABLE, expected))
  })

  it('deixa o cursor na célula nova', () => {
    const field = applyAt('1 |', 'row-below')
    expect(sourceTableAt(field.value, field.selectionStart)).toMatchObject({ row: 2, column: 0 })
  })
})

describe('diagramas no código', () => {
  const source = 'a\n\n```mermaid\nflowchart LR\n```\n\n```js\nx\n```\n\n```mermaid\npie\n```\n'

  it('acha o diagrama do cursor e troca só ele', () => {
    expect(fenceAt(source, source.indexOf('pie'))).toBe(1)
    expect(fenceAt(source, source.indexOf('x'))).toBe(-1)
    expect(diagramSourceOf(source, 1)).toBe('pie')
    expect(replaceDiagramSource(source, 1, 'gantt\n  a')).toBe(source.replace('pie', 'gantt\n  a'))
  })

  it('três crases no código do diagrama não fecham o bloco', () => {
    expect(replaceDiagramSource(source, 1, 'pie\n```')).toBe(source.replace('pie', 'pie\n'))
  })
})
