import type { DiagramNode, NodeItem } from '../../types/mermaid.types'
import { unescapeText } from '../text'
import type { DiagramReader } from './reader'

/** o formato, como abre e como fecha; na ordem de leitura */
export const IDEA_SHAPES: [shape: string, open: string, close: string][] = [
  ['circle', '((', '))'],
  ['bang', '))', '(('],
  ['hex', '{{', '}}'],
  ['cloud', ')', '('],
  ['round', '(', ')'],
  ['rect', '[', ']'],
]

function readIdea(text: string): Pick<DiagramNode, 'shape' | 'prefix' | 'text'> {
  for (const [shape, open, close] of IDEA_SHAPES) {
    const at = text.indexOf(open)
    const fits = at >= 0 && text.endsWith(close) && text.length >= at + open.length + close.length
    if (!fits || /[()[\]{}]/.test(text.slice(0, at))) continue
    const content = text.slice(at + open.length, text.length - close.length).trim()
    return { shape, prefix: text.slice(0, at).trim(), text: content.replace(/^"|"$/g, '') }
  }
  return { shape: 'none', prefix: '', text }
}

export const readMindmap: DiagramReader = (diagram, lines) => {
  /** os recuos das ideias acima da atual */
  const indents: number[] = []
  let count = 0
  for (const line of lines) {
    const text = line.trim()
    if (!text) continue
    if (/^(%%|:::|::icon)/.test(text)) {
      const last = diagram.items.at(-1) as NodeItem | undefined
      if (last && !/^%%/.test(text)) (last.extras ??= []).push(text)
      continue
    }
    const indent = line.match(/^\s*/)![0].replace(/\t/g, '    ').length
    while (indents.length && indents.at(-1)! >= indent) indents.pop()
    indents.push(indent)

    const idea = readIdea(text)
    // só a primeira ideia fica no centro
    const level = indents.length - 1 || (diagram.items.length ? 1 : 0)
    const id = `node_${count++}`
    diagram.nodes.set(id, { id, ...idea, text: unescapeText(idea.text), level })
    diagram.items.push({ type: 'node', id })
  }
}
