import { describe, expect, it } from 'vitest'
import { findFolderPages } from './folder-pages'
import { linkResolver, pathForLink } from './links'

const documents = ['Início.md', 'Viagens/Viagem a Lisboa.md', 'Viagens/Roteiro/Dia 2.md', 'Notas/index.md'].map(
  (path) => ({ path, content: '' }),
)
const resolver = linkResolver(documents, findFolderPages(documents))
const resolve = (link: Parameters<typeof resolver>[0], from = 'Viagens/Viagem a Lisboa.md') => resolver(link, from)

describe('linkResolver', () => {
  it.each([
    ['ao lado, com ou sem .md', 'Roteiro/Dia%202', 'Viagens/Roteiro/Dia 2.md'],
    ['acima', '../In%C3%ADcio.md', 'Início.md'],
    ['a página de uma pasta', '../Notas/', 'Notas/index.md'],
  ])('%s', (_, url, path) => {
    expect(resolve({ url })).toEqual({ path, anchor: undefined })
  })

  it('acha pelo nome, com o título depois do #', () => {
    expect(resolve({ wiki: 'dia 2#Almoço' })).toEqual({ path: 'Viagens/Roteiro/Dia 2.md', anchor: 'Almoço' })
    expect(resolve({ wiki: 'Notas' })?.path).toBe('Notas/index.md')
  })

  it('só com # fica no mesmo documento', () => {
    expect(resolve({ url: '#o-bairro' })).toEqual({ path: 'Viagens/Viagem a Lisboa.md', anchor: 'o-bairro' })
  })

  it('devolve null se o documento não existe', () => {
    expect(resolve({ url: 'Dia%209.md' })).toBeNull()
    expect(resolve({ wiki: 'Nada' })).toBeNull()
  })
})

describe('pathForLink', () => {
  it('diz onde o documento que falta seria criado', () => {
    expect(pathForLink({ url: 'Roteiro/Dia%209' }, 'Viagens/a.md')).toBe('Viagens/Roteiro/Dia 9.md')
    expect(pathForLink({ url: '../b.md#x' }, 'Viagens/a.md')).toBe('b.md')
    expect(pathForLink({ wiki: 'Nova' }, 'Viagens/a.md')).toBe('Viagens/Nova.md')
  })
})
