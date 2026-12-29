// O diagrama como o editor o vê. O que ele não entende é guardado e volta para o código como estava.
import type { Diagram, DiagramGroup, DiagramNode, Point } from '../types/mermaid.types'
import { readGrid, writeGrid } from './front-matter'
import { headerLineOf, kindOf } from './kinds'
import { isEditable, readerOf } from './read'
import { writerOf } from './write'

/** as posições livres ficam num comentário: %% layout objeto:x,y */
const POSITIONS = /^\s*%% layout /

function takePositions(lines: string[]): Record<string, Point> | null {
  const at = lines.findIndex((line) => POSITIONS.test(line))
  if (at < 0) return null
  const positions: Record<string, Point> = {}
  for (const part of lines[at].trim().slice(10).split(' ')) {
    const match = part.match(/^(.+):(-?[\d.]+),(-?[\d.]+)$/)
    if (match) positions[decodeURIComponent(match[1])] = { x: +match[2], y: +match[3] }
  }
  lines.splice(at, 1)
  return positions
}

/** A@{ row: 1, column: 2 } vale o mesmo que a grade das configurações */
function takeCellFromProps(diagram: Diagram, target: DiagramNode | DiagramGroup) {
  if (target.props?.row == null || target.props.column == null) return
  const { row, column, ...props } = target.props
  diagram.grid![target.id] = { row: +row, column: +column }
  target.props = props
}

export function parseDiagram(source: string): Diagram {
  const kind = kindOf(source)
  const lines = source.replace(/\s+$/, '').split('\n')
  const headerLine = headerLineOf(lines)
  const diagram: Diagram = {
    kind,
    preamble: lines.slice(0, headerLine).filter((line) => line.trim()),
    header: (lines[headerLine] || '').trim(),
    items: [],
    nodes: new Map(),
    groups: new Map(),
    parents: new Map(),
    members: new Map(),
    positions: null,
    grid: null,
    hadGrid: false,
  }
  if (!isEditable(kind)) return diagram

  const body = lines.slice(headerLine + 1)
  if (kind === 'flow') {
    // graph LR; A --> B
    const sameLine = diagram.header.match(/^((?:flowchart|graph)(?:-\w+)?\s*\w*)\s*;(.*)$/)
    if (sameLine) {
      diagram.header = sameLine[1]
      body.unshift(sameLine[2])
    }
  }
  diagram.positions = takePositions(body)
  readerOf(kind)(diagram, body)
  diagram.grid = readGrid(diagram.preamble)
  diagram.hadGrid = !!diagram.grid
  if (diagram.grid) {
    diagram.positions = null
    diagram.nodes.forEach((node) => takeCellFromProps(diagram, node))
    diagram.groups.forEach((group) => takeCellFromProps(diagram, group))
  }
  return diagram
}

export function writeDiagram(diagram: Diagram): string {
  if (!isEditable(diagram.kind)) throw new Error(`diagrama sem editor: ${diagram.kind}`)
  const exists = (id: string) => diagram.nodes.has(id) || diagram.groups.has(id)
  const positions = Object.entries(diagram.positions ?? {})
    .filter(([id]) => exists(id))
    .map(([id, { x, y }]) => `${encodeURIComponent(id)}:${Math.round(x)},${Math.round(y)}`)
  const grid = diagram.grid && Object.fromEntries(Object.entries(diagram.grid).filter(([id]) => exists(id)))
  return [
    ...(grid || diagram.hadGrid ? writeGrid(diagram.preamble, grid) : diagram.preamble),
    diagram.header,
    ...writerOf(diagram.kind)(diagram),
    ...(positions.length ? [`  %% layout ${positions.join(' ')}`] : []),
  ].join('\n')
}
