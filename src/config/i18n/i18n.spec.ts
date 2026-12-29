// Todo texto do app precisa existir em cada idioma, com os mesmos espaços {0}, {1}…
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { t, tn } from '.'

const DICTIONARIES = import.meta.glob<Record<string, string>>('./*.json', { import: 'default', eager: true })

const read = (file: string) => fs.readFileSync(file, 'utf8')
const sourcesIn = (folder: string) =>
  fs
    .readdirSync(folder, { recursive: true, encoding: 'utf8' })
    .filter((file) => /\.(ts|vue)$/.test(file) && !file.endsWith('.spec.ts'))
    .map((file) => read(path.join(folder, file)))
    .join('\n')
const sources = sourcesIn('src')

const STRING = String.raw`(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")`
const unescape = (text: string) => text.replace(/\\(.)/g, (_, c) => (c === 'n' ? '\n' : c))
const valuesOf = (match: RegExpMatchArray) => match.slice(1).filter((value) => value !== undefined)

/** os textos escritos em t('…') e tn(n, '…', '…') */
function textsInInterface() {
  const single = [...sources.matchAll(new RegExp(String.raw`\bt\(\s*` + STRING, 'g'))]
  const counted = [
    ...sources.matchAll(new RegExp(String.raw`\btn\([^'"]*?,\s*` + STRING + String.raw`,\s*` + STRING, 'g')),
  ]
  return [...single, ...counted].flatMap(valuesOf).map(unescape)
}

/** os que o programa em Rust manda: o menu do Mac e as mensagens de erro */
function textsInProgram() {
  const menu = [...read('src-tauri/src/mac.rs').matchAll(/\bt\("([^"]+)"\)/g)]
  const [files] = read('src-tauri/src/arquivos.rs').split('#[cfg(test)]')
  const program = read('src-tauri/src/main.rs') + files + read('src-tauri/src/lixeira.rs')
  const errors = [...program.matchAll(/(?:Err\(|ok_or\(|\|\| )"([^"]+)"/g)]
  return [...menu, ...errors].map((match) => match[1])
}

/** na versão de navegador e na extensão do VS Code, os mesmos comandos recusam com CommandError */
const textsInCommands = () =>
  [...(sources + sourcesIn('vscode/src')).matchAll(/new CommandError\('([^']+)'\)/g)].map((match) => match[1])

/** sinais para a interface, não mensagens */
const isSignal = (text: string) => /^(existe|mudou|sumiu|sem lixeira|cancelado)$/.test(text)

const texts = new Set(
  [...textsInInterface(), ...textsInProgram(), ...textsInCommands()].filter((text) => !isSignal(text)),
)
const placeholders = (text: string) => (text.match(/\{\d\}/g) ?? []).sort().join()

describe.each(Object.entries(DICTIONARIES))('%s', (_, dictionary) => {
  const keys = Object.keys(dictionary).filter((key) => !key.startsWith('_'))

  it('tem nome e local', () => {
    expect(dictionary._nome).toBeTruthy()
    expect(dictionary._local).toBeTruthy()
  })

  it('traduz todos os textos', () => {
    expect([...texts].filter((text) => !(text in dictionary))).toEqual([])
  })

  it('não guarda textos que saíram do app', () => {
    expect(keys.filter((key) => !texts.has(key))).toEqual([])
  })

  it('usa os mesmos espaços {0} do português', () => {
    expect(
      keys.filter((key) => placeholders(key) !== placeholders(dictionary[key]) || !dictionary[key].trim()),
    ).toEqual([])
  })
})

describe('t e tn', () => {
  it('trocam {0} pelo valor e escolhem entre um e vários', () => {
    expect(t('texto que não existe {0} e {1}', 'a', 2)).toBe('texto que não existe a e 2')
    expect(tn(1, '{0} coisa', '{0} coisas')).toBe('1 coisa')
    expect(tn(3, '{0} coisa', '{0} coisas')).toBe('3 coisas')
  })

  it('não mostram o contexto que só ajuda a traduzir', () => {
    expect(t('Texto inventado§contexto')).toBe('Texto inventado')
  })
})
