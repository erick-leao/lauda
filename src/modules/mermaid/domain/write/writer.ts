import type { Diagram } from '../../types/mermaid.types'

/** escreve o diagrama do modelo, sem a primeira linha */
export type DiagramWriter = (diagram: Diagram) => string[]

export const indent = (depth: number) => '  '.repeat(depth)

export const singleLine = (text: string) => text.replace(/\n/g, ' ')
