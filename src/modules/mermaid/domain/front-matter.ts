// O começo do código, entre "---": o Lauda só mexe em "layout" e "grid", que guardam as linhas e colunas.
import type { GridCell } from '../types/mermaid.types'
import { readProps } from './text'

/** uma linha do YAML e as que estão recuadas abaixo dela */
interface YamlLine {
  text: string
  children: YamlLine[]
}

function readTree(lines: string[]): YamlLine {
  const root: YamlLine = { text: '', children: [] }
  const path = [{ line: root, indent: -1 }]
  for (const text of lines) {
    if (!text.trim()) continue
    const indent = text.match(/^\s*/)![0].length
    while (path.length > 1 && path.at(-1)!.indent >= indent) path.pop()
    const line = { text: text.trim(), children: [] }
    path.at(-1)!.line.children.push(line)
    path.push({ line, indent })
  }
  return root
}

const writeTree = (line: YamlLine, depth: number): string[] =>
  line.children.flatMap((child) => ['  '.repeat(depth) + child.text, ...writeTree(child, depth + 1)])

const childOf = (line: YamlLine | undefined, key: string) =>
  line?.children.find((child) => child.text.replace(/["']/g, '').startsWith(key + ':'))

/** separa o que está entre "---" do que vem depois */
function splitPreamble(preamble: string[]): [yaml: string[], rest: string[]] | null {
  const start = preamble.findIndex((line) => line.trim() === '---')
  const end = start < 0 ? -1 : preamble.findIndex((line, i) => i > start && line.trim() === '---')
  return end < 0 ? null : [preamble.slice(start + 1, end), preamble.slice(end + 1)]
}

// o começo e o fim do diagrama de estados têm outro nome na grade
const GRID_NAMES: Record<string, string> = { '[*]s': 'root_start', '[*]e': 'root_end' }
const gridNameOf = (id: string) => GRID_NAMES[id] || id
const idOfGridName = (name: string) => Object.keys(GRID_NAMES).find((id) => GRID_NAMES[id] === name) || name

export function readGrid(preamble: string[]): Record<string, GridCell> | null {
  const parts = splitPreamble(preamble)
  const config = parts && childOf(readTree(parts[0]), 'config')
  const layout = config && childOf(config, 'layout')
  if (!layout || !/^["']?layout["']?:\s*["']?grid["']?$/.test(layout.text)) return null
  const grid: Record<string, GridCell> = {}
  for (const { text } of childOf(childOf(config, 'grid'), 'placements')?.children ?? []) {
    const match = text.match(/^(?:"([^"]+)"|'([^']+)'|([^:]+)):\s*\{(.*)\}$/)
    const { row, column } = match ? readProps(match[4]) : {}
    if (match && row != null && column != null)
      grid[idOfGridName(match[1] || match[2] || match[3].trim())] = { row: +row, column: +column }
  }
  return grid
}

function writePlacement([id, { row, column }]: [string, GridCell]): YamlLine {
  const name = gridNameOf(id)
  const isPlain = /^[\p{L}_][\p{L}\p{N}_-]*$/u.test(name) && !/^(true|false|null)$/i.test(name)
  return { text: `${isPlain ? name : `"${name}"`}: { row: ${row}, column: ${column} }`, children: [] }
}

/** o começo do código com esta grade, ou sem nenhuma */
export function writeGrid(preamble: string[], grid: Record<string, GridCell> | null): string[] {
  const [yaml, rest] = splitPreamble(preamble) || [[], preamble]
  const root = readTree(yaml)
  let config = childOf(root, 'config')

  if (config) {
    const layout = childOf(config, 'layout')
    const settings = childOf(config, 'grid')
    config.children = config.children.filter((line) => line !== layout || !/grid/.test(line.text))
    if (settings) {
      const placements = childOf(settings, 'placements')
      settings.children = settings.children.filter((line) => line !== placements)
      if (!grid || !settings.children.length) config.children = config.children.filter((line) => line !== settings)
    }
  }
  if (grid) {
    if (!config) root.children.push((config = { text: 'config:', children: [] }))
    let settings = childOf(config, 'grid')
    if (!settings) config.children.push((settings = { text: 'grid:', children: [] }))
    config.children = [
      { text: 'layout: grid', children: [] },
      ...config.children.filter((line) => !/^["']?layout/.test(line.text)),
    ]
    settings.children.push({ text: 'placements:', children: Object.entries(grid).map(writePlacement) })
  } else if (config && !config.children.length) root.children = root.children.filter((line) => line !== config)

  return root.children.length ? ['---', ...writeTree(root, 0), '---', ...rest] : rest
}
