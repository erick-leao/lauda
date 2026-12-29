import { describe, expect, it } from 'vitest'
import { canMoveTo, emptyFoldersAfter, movedPath, pathsOfItem, planMove, reversed, type Item } from './moves'

const contents = {
  documents: [
    'Início.md',
    'Viagens/Lisboa.markdown',
    'Viagens/Dia 2.md',
    'Viagens/Dia 2/Ingressos.md',
    'Selo/selo.md',
    'Selo/Regras.md',
    'Notas/index.md',
  ].map((path) => ({ path, content: '' })),
  emptyFolders: ['Vazia'],
  images: ['Viagens/Lisboa/bonde.png'],
}
const documentAt = (opens: string): Item => {
  const path = opens.replace(/\.\w+$/, '')
  return { type: 'document', path, name: path.split('/').pop()!, opens }
}
const folderAt = (path: string, opens?: string): Item => ({
  type: 'folder',
  path,
  name: path.split('/').pop()!,
  opens,
})
const plan = (item: Item, to: { folder?: string; name?: string }) =>
  planMove(item, to, contents)?.moves.map(({ from, to }) => `${from} > ${to}`)

describe('planMove', () => {
  it('troca o nome e mantém a extensão', () => {
    expect(plan(documentAt('Início.md'), { name: 'Casa' })).toEqual(['Início.md > Casa.md'])
  })

  it('leva junto a pasta com o nome do documento, também quando só tem imagens', () => {
    expect(plan(documentAt('Viagens/Dia 2.md'), { folder: 'Notas' })).toEqual([
      'Viagens/Dia 2.md > Notas/Dia 2.md',
      'Viagens/Dia 2 > Notas/Dia 2',
    ])
    expect(plan(documentAt('Viagens/Lisboa.markdown'), { name: 'Porto' })).toEqual([
      'Viagens/Lisboa.markdown > Viagens/Porto.markdown',
      'Viagens/Lisboa > Viagens/Porto',
    ])
  })

  it('a página com o nome da pasta continua a ser a página dela', () => {
    const selo = folderAt('Selo', 'Selo/selo.md')
    expect(plan(selo, { name: 'Carimbo' })).toEqual(['Selo > Carimbo', 'Carimbo/selo.md > Carimbo/Carimbo.md'])
    expect(plan(selo, { folder: 'Notas' })).toEqual(['Selo > Notas/Selo'])
    expect(plan(folderAt('Notas', 'Notas/index.md'), { name: 'Textos' })).toEqual(['Notas > Textos'])
  })

  it('recusa um lugar que já tem um item com esse nome, mesmo com outras maiúsculas', () => {
    expect(plan(documentAt('Início.md'), { name: 'notas' })).toBeUndefined()
    expect(plan(documentAt('Início.md'), { name: 'Vazia' })).toBeUndefined()
    expect(plan(folderAt('Selo'), { name: 'início' })).toBeUndefined()
    expect(plan(documentAt('Viagens/Dia 2.md'), { name: 'lisboa' })).toBeUndefined()
  })

  it('aceita trocar só as maiúsculas, e não muda nada com o mesmo nome', () => {
    expect(plan(documentAt('Início.md'), { name: 'INÍCIO' })).toEqual(['Início.md > INÍCIO.md'])
    expect(plan(documentAt('Início.md'), { name: 'Início' })).toEqual([])
  })
})

describe('canMoveTo', () => {
  it('um item não vai para onde já está nem para dentro dele', () => {
    const viagens = folderAt('Viagens')
    expect(canMoveTo(viagens, 'Notas')).toBe(true)
    expect(canMoveTo(viagens, '')).toBe(false)
    expect(canMoveTo(viagens, 'Viagens')).toBe(false)
    expect(canMoveTo(viagens, 'Viagens/Dia 2')).toBe(false)
    expect(canMoveTo(folderAt('Viagens/Dia 2'), '')).toBe(true)
  })
})

describe('movedPath e reversed', () => {
  const moves = [
    { from: 'Selo', to: 'Notas/Carimbo' },
    { from: 'Notas/Carimbo/selo.md', to: 'Notas/Carimbo/Carimbo.md' },
  ]
  it('seguem as mudanças na ordem, e voltam', () => {
    expect(movedPath('Selo/selo.md', moves)).toBe('Notas/Carimbo/Carimbo.md')
    expect(movedPath('Selo/Regras.md', moves)).toBe('Notas/Carimbo/Regras.md')
    expect(movedPath('Selos/a.md', moves)).toBe('Selos/a.md')
    expect(movedPath('Notas/Carimbo/Carimbo.md', reversed(moves))).toBe('Selo/selo.md')
  })
})

describe('pathsOfItem', () => {
  it('são o arquivo e a pasta dele, se houver', () => {
    expect(pathsOfItem(documentAt('Viagens/Dia 2.md'), contents)).toEqual(['Viagens/Dia 2.md', 'Viagens/Dia 2'])
    expect(pathsOfItem(documentAt('Início.md'), contents)).toEqual(['Início.md'])
    expect(pathsOfItem(folderAt('Selo'), contents)).toEqual(['Selo'])
  })
})

describe('emptyFoldersAfter', () => {
  it('a pasta que perdeu o último documento continua na lista', () => {
    const left = [{ path: 'Notas/index.md', content: '' }]
    expect(emptyFoldersAfter(['Vazia'], left, ['Viagens/Lisboa.md', 'Notas/a.md', 'b.md'])).toEqual([
      'Vazia',
      'Viagens',
    ])
  })
})
