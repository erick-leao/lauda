// Os blocos ```mermaid do documento.
export interface Fence {
  /** a linha que abre e a que fecha */
  from: number
  to: number
}

export function diagramFencesOf(source: string): Fence[] {
  const fences: Fence[] = []
  let open: { from: number; isDiagram: boolean } | null = null
  source.split('\n').forEach((line, index) => {
    if (!/^```/.test(line)) return
    if (!open) {
      open = { from: index, isDiagram: line.slice(3).trim() === 'mermaid' }
      return
    }
    if (open.isDiagram) fences.push({ from: open.from, to: index })
    open = null
  })
  return fences
}

const lineAt = (source: string, caret: number) => source.slice(0, caret).split('\n').length - 1

/** em qual diagrama do documento o cursor está; -1 se em nenhum */
export function fenceAt(source: string, caret: number) {
  const line = lineAt(source, caret)
  return diagramFencesOf(source).findIndex(({ from, to }) => line >= from && line <= to)
}

/** o primeiro diagrama que termina no cursor ou depois dele */
export function fenceEndingAfter(source: string, caret: number) {
  const line = lineAt(source, caret)
  return Math.max(
    0,
    diagramFencesOf(source).findIndex(({ to }) => to >= line - 1),
  )
}

export function diagramSourceOf(source: string, index: number) {
  const fence = diagramFencesOf(source)[index]
  return (
    fence &&
    source
      .split('\n')
      .slice(fence.from + 1, fence.to)
      .join('\n')
  )
}

/** o documento com outro código no diagrama; três crases dentro dele o fechariam antes da hora */
export function replaceDiagramSource(source: string, index: number, diagram: string) {
  const fence = diagramFencesOf(source)[index]
  if (!fence) return source
  const lines = source.split('\n')
  lines.splice(fence.from + 1, fence.to - fence.from - 1, ...diagram.replace(/^```/gm, '').split('\n'))
  return lines.join('\n')
}
