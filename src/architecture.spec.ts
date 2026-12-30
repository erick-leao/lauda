// As regras de dependência do README, conferidas em cada mudança.
import { describe, expect, it } from 'vitest'

const sources = import.meta.glob('./**/*.{ts,vue}', { query: '?raw', import: 'default', eager: true }) as Record<
  string,
  string
>
const files = Object.entries(sources)
  .map(([path, code]) => ({ path: path.slice(2), code }))
  .filter(({ path }) => !path.endsWith('.spec.ts'))

/** de que outros módulos cada um pode depender: sempre dos que estão abaixo dele, nunca em círculo */
const MODULES: Record<string, string[]> = {
  mermaid: [],
  markdown: ['mermaid'],
  workspace: ['markdown'],
  editor: ['workspace', 'markdown', 'mermaid'],
  outline: ['editor', 'workspace', 'markdown'],
  pdf: ['editor', 'workspace', 'markdown', 'mermaid'],
  search: ['workspace', 'markdown'],
  mascot: ['pdf', 'editor', 'workspace'],
  settings: ['mascot', 'workspace'],
  home: ['settings', 'workspace'],
  diagram: ['mermaid'],
}

/** dentro de um módulo, cada camada só conhece as que vêm antes dela */
const LAYERS = ['types', 'domain', 'services', 'stores', 'composables', 'components', 'views']

/** o que todos usam e que não conhece nenhum módulo */
const SHARED = [
  'types',
  'utils',
  'services',
  'config',
  'assets',
  'stores',
  'composables',
  'components',
  'layouts',
  'boot',
]

interface Import {
  path: string
  /** o caminho do que é importado, a partir de src */
  target: string
}

const resolve = (from: string, address: string) => {
  if (address.startsWith('@/')) return address.slice(2)
  const parts = from.split('/').slice(0, -1)
  for (const part of address.split('/')) {
    if (part === '..') parts.pop()
    else if (part !== '.') parts.push(part)
  }
  return parts.join('/')
}

const imports: Import[] = files.flatMap(({ path, code }) =>
  [...code.matchAll(/(?:from|import)\s*\(?\s*'((?:@\/|\.)[^']+)'/g)].map(([, address]) => ({
    path,
    target: resolve(path, address),
  })),
)

const moduleOf = (path: string) => path.match(/^modules\/([^/]+)/)?.[1]
const layerOf = (path: string) => path.match(/^modules\/[^/]+\/([^/]+)\//)?.[1]
const wrong = (isWrong: (found: Import) => unknown) =>
  imports.filter(isWrong).map(({ path, target }) => `${path} importa ${target}`)

describe('módulos', () => {
  it('são os que o README descreve, cada um com a sua entrada', () => {
    const found = new Set(files.map(({ path }) => moduleOf(path)).filter(Boolean))
    expect([...found].sort()).toEqual(Object.keys(MODULES).sort())
    for (const name of found) expect(sources).toHaveProperty([`./modules/${name}/index.ts`])
  })

  it('não dependem uns dos outros em círculo', () => {
    const below = (name: string, path: string[] = []): string[] => {
      expect(path).not.toContain(name)
      return MODULES[name].flatMap((other) => [other, ...below(other, [...path, name])])
    }
    Object.keys(MODULES).forEach((name) => below(name))
  })

  it('só dependem dos que estão abaixo deles', () => {
    expect(
      wrong(({ path, target }) => {
        const [from, to] = [moduleOf(path), moduleOf(target)]
        return from && to && from !== to && !MODULES[from].includes(to)
      }),
    ).toEqual([])
  })

  it('só são usados de fora pela entrada', () => {
    expect(
      wrong(({ path, target }) => {
        const to = moduleOf(target)
        return to && to !== moduleOf(path) && target !== `modules/${to}`
      }),
    ).toEqual([])
  })

  it('são juntados só pelo App.vue, ou pelo VsCodeApp.vue no VS Code: o que é de todos não conhece nenhum', () => {
    const isRoot = (path: string) => /^(VsCode)?App\.vue$/.test(path)
    expect(wrong(({ path, target }) => !moduleOf(path) && moduleOf(target) && !isRoot(path))).toEqual([])
  })
})

describe('camadas', () => {
  it('dentro de um módulo, a dependência vai da tela para o serviço', () => {
    expect(files.map(({ path }) => layerOf(path)).filter((layer) => layer && !LAYERS.includes(layer))).toEqual([])
    expect(
      wrong(({ path, target }) => {
        const [from, to] = [layerOf(path), layerOf(target)]
        return moduleOf(path) === moduleOf(target) && from && to && LAYERS.indexOf(to) > LAYERS.indexOf(from)
      }),
    ).toEqual([])
  })

  it('no que é de todos, também', () => {
    const position = (path: string) => SHARED.indexOf(path.split('/')[0])
    expect(
      wrong(({ path, target }) => position(path) >= 0 && position(target) >= 0 && position(target) > position(path)),
    ).toEqual([])
  })

  it('as telas não falam com o programa em Rust', () => {
    expect(wrong(({ path, target }) => path.endsWith('.vue') && target.startsWith('services/native'))).toEqual([])
  })

  it('só o cliente fala com o Tauri', () => {
    const outside = files.filter(
      ({ path, code }) => /@tauri-apps|__TAURI/.test(code) && !path.startsWith('services/native/'),
    )
    expect(outside.map(({ path }) => path)).toEqual([])
  })
})

describe('nomes e formato', () => {
  const inFolder = (folder: string) => files.filter(({ path }) => new RegExp(`(^|/)${folder}/`).test(path))
  const badNames = (folder: string, pattern: RegExp) =>
    inFolder(folder)
      .map(({ path }) => path)
      .filter((path) => !pattern.test(path.split('/').pop()!))

  it('cada tipo de arquivo tem o nome do que é', () => {
    expect(badNames('stores', /^[a-z-]+\.store\.ts$/)).toEqual([])
    expect(badNames('composables', /^use[A-Z]\w*\.ts$/)).toEqual([])
    expect(badNames('views', /^[A-Z]\w*\.vue$/)).toEqual([])
    expect(badNames('components', /^[A-Z]\w*\.vue$/)).toEqual([])
  })

  it('componentes usam a Composition API com TypeScript', () => {
    const others = files.filter(({ path, code }) => path.endsWith('.vue') && !/<script setup lang="ts"[ >]/.test(code))
    // um componente sem lógica nenhuma pode ter só o desenho
    expect(others.filter(({ code }) => code.includes('<script')).map(({ path }) => path)).toEqual([])
  })
})
