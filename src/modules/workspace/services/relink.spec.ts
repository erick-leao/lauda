import { describe, expect, it } from 'vitest'
import type { Move } from '../types/workspace.types'
import { relinker } from './relink'

const documents = [
  'Início.md',
  'Notas/index.md',
  'Notas/Lista de leitura.md',
  'Viagens/Lisboa.md',
  'Viagens/Roteiro/Dia 1.md',
  'Viagens/Roteiro/Dia 2.md',
  'Viagens/Roteiro/Dia 2/Ingressos.md',
].map((path) => ({ path, content: '' }))

/** como fica o texto escrito em `path` depois das mudanças */
const relink = (moves: Move[], path: string, content: string) => relinker(documents, moves)(path, content)

const renameDay = [
  { from: 'Viagens/Roteiro/Dia 2.md', to: 'Viagens/Roteiro/Sábado.md' },
  { from: 'Viagens/Roteiro/Dia 2', to: 'Viagens/Roteiro/Sábado' },
]
const moveLisbon = [{ from: 'Viagens/Lisboa.md', to: 'Notas/Lisboa.md' }]
const moveTrips = [{ from: 'Viagens', to: 'Arquivo/Viagens' }]

describe('quem aponta para o que mudou', () => {
  it.each([
    ['com .md', '[a](Roteiro/Dia%202.md)', '[a](Roteiro/S%C3%A1bado.md)'],
    ['sem .md', '[a](Roteiro/Dia%202)', '[a](Roteiro/S%C3%A1bado)'],
    ['com o título', '[a](Roteiro/Dia%202.md#almo%C3%A7o)', '[a](Roteiro/S%C3%A1bado.md#almo%C3%A7o)'],
    ['com ./', '[a](./Roteiro/Dia%202.md)', '[a](./Roteiro/S%C3%A1bado.md)'],
    ['a partir da raiz', '[a](/Viagens/Roteiro/Dia%202.md)', '[a](/Viagens/Roteiro/S%C3%A1bado.md)'],
    ['entre <>', '[a](<Roteiro/Dia 2.md>)', '[a](<Roteiro/S%C3%A1bado.md>)'],
    ['de dentro da pasta dele', '[a](Roteiro/Dia%202/Ingressos.md)', '[a](Roteiro/S%C3%A1bado/Ingressos.md)'],
    ['pelo nome', '[[dia 2#Almoço|sábado]] e [[Dia 2]]', '[[Sábado#Almoço|sábado]] e [[Sábado]]'],
    ['imagem de dentro', '![b](Roteiro/Dia%202/bonde.png)', '![b](Roteiro/S%C3%A1bado/bonde.png)'],
  ])('%s', (_, before, after) => {
    expect(relink(renameDay, 'Viagens/Lisboa.md', before)).toBe(after)
  })

  it('mantém os acentos como a pessoa escreveu', () => {
    const moves = [{ from: 'Início.md', to: 'Notas/Início.md' }]
    expect(relink(moves, 'Viagens/Lisboa.md', '[a](../Início.md) [b](../In%C3%ADcio.md)')).toBe(
      '[a](../Notas/Início.md) [b](../Notas/In%C3%ADcio.md)',
    )
  })

  it('não mexe nos outros links, nem nos escritos de um jeito diferente', () => {
    const text = '[a](roteiro/dia%201.md) [b](https://x.y/Dia%202.md) [c](#dia-2) [[Dia 1]] [d](Nada.md) [e](../Notas/)'
    expect(relink(renameDay, 'Viagens/Lisboa.md', text)).toBe(text)
  })

  it('o link para uma pasta acompanha a pasta', () => {
    expect(relink([{ from: 'Notas', to: 'Textos' }], 'Início.md', '[a](Notas/) [b](Notas) [[Notas]]')).toBe(
      '[a](Textos/) [b](Textos) [[Textos]]',
    )
  })

  it('num diagrama também', () => {
    const diagram = (url: string) => '```mermaid\nflowchart LR\n  A[Dia 2]\n  click A "' + url + '"\n```'
    expect(relink(renameDay, 'Viagens/Lisboa.md', diagram('Roteiro/Dia%202.md'))).toBe(
      diagram('Roteiro/S%C3%A1bado.md'),
    )
  })
})

describe('os links do documento que mudou de pasta', () => {
  it.each([
    ['documento', '[a](Roteiro/Dia%201.md)', '[a](../Viagens/Roteiro/Dia%201.md)'],
    ['documento da pasta nova', '[a](../Notas/Lista%20de%20leitura.md)', '[a](Lista%20de%20leitura.md)'],
    ['imagem', '![a](imagens/bonde.png)', '![a](../Viagens/imagens/bonde.png)'],
    ['arquivo que o Lauda não mostra', '[a](contas.xlsx)', '[a](../Viagens/contas.xlsx)'],
    ['arquivo de fora da pasta aberta', '[a](../../fora.md)', '[a](../../fora.md)'],
    ['ele mesmo', '[a](Lisboa.md) [b](#bairro)', '[a](Lisboa.md) [b](#bairro)'],
    ['pelo nome', '[[Dia 1]]', '[[Dia 1]]'],
  ])('%s', (_, before, after) => {
    expect(relink(moveLisbon, 'Viagens/Lisboa.md', before)).toBe(after)
  })

  it('numa pasta mais funda, o de fora também', () => {
    expect(relink(moveTrips, 'Viagens/Lisboa.md', '[a](../../fora.md)')).toBe('[a](../../../fora.md)')
  })

  it('o que vai junto continua igual', () => {
    const text = '[a](Roteiro/Dia%201.md) ![b](imagens/bonde.png) [[Dia 2]]'
    expect(relink(moveTrips, 'Viagens/Lisboa.md', text)).toBe(text)
    expect(relink(moveTrips, 'Viagens/Lisboa.md', '[a](../In%C3%ADcio.md)')).toBe('[a](../../In%C3%ADcio.md)')
  })
})

describe('nomes repetidos', () => {
  it('um link pelo nome que passaria a levar a outro vira um endereço', () => {
    const moves = [{ from: 'Viagens/Roteiro/Dia 1.md', to: 'Viagens/Roteiro/Lisboa.md' }]
    expect(relink(moves, 'Início.md', '[[Dia 1]] [[Dia 1#Manhã|primeiro]] [[Lisboa]]')).toBe(
      '[Lisboa](Viagens/Roteiro/Lisboa.md) [primeiro](Viagens/Roteiro/Lisboa.md#Manhã) [[Lisboa]]',
    )
  })
})
