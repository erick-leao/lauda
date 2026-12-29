import type { Diagram } from '../../types/mermaid.types'

const directionItem = (diagram: Diagram) =>
  diagram.items.find((item) => item.type === 'raw' && /^direction\b/.test(item.text)) as { text: string } | undefined

export function isHorizontal(diagram: Diagram) {
  if (diagram.kind === 'flow') return /\b(LR|RL)\b/.test(diagram.header)
  return /LR|RL/.test(directionItem(diagram)?.text ?? '')
}

/** troca entre deitado e em pé */
export function toggleDirection(diagram: Diagram) {
  if (diagram.kind === 'flow') {
    const [, name, engine, direction] = diagram.header.match(/^(flowchart|graph)((?:-\w+)?)\s*(\w*)/)!
    diagram.header = `${name}${engine} ${/^(LR|RL)$/.test(direction) ? 'TD' : 'LR'}`
    return
  }
  const item = directionItem(diagram)
  if (item) item.text = `direction ${/LR|RL/.test(item.text) ? 'TB' : 'LR'}`
  else diagram.items.unshift({ type: 'raw', text: 'direction LR' })
}
