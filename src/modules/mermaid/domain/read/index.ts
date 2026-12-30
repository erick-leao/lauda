import type { EditableKind, KindId } from '../../types/mermaid.types'
import { readC4Diagram } from './c4'
import { readClassDiagram } from './class'
import { readEntityDiagram } from './entity'
import { readFlowchart } from './flowchart'
import { readMindmap } from './mindmap'
import type { DiagramReader } from './reader'
import { readSequenceDiagram } from './sequence'
import { readStateDiagram } from './state'

const READERS: Record<EditableKind, DiagramReader> = {
  flow: readFlowchart,
  state: readStateDiagram,
  class: readClassDiagram,
  er: readEntityDiagram,
  seq: readSequenceDiagram,
  mind: readMindmap,
  c4: readC4Diagram,
}

/** o editor entende este tipo; os outros são editados pelo código */
export const isEditable = (kind: KindId): kind is EditableKind => kind in READERS

export const readerOf = (kind: EditableKind) => READERS[kind]
