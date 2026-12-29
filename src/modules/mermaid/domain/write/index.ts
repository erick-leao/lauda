import type { EditableKind } from '../../types/mermaid.types'
import { writeClassDiagram } from './class'
import { writeEntityDiagram } from './entity'
import { writeFlowchart } from './flowchart'
import { writeMindmap } from './mindmap'
import { writeSequenceDiagram } from './sequence'
import { writeStateDiagram } from './state'
import type { DiagramWriter } from './writer'

const WRITERS: Record<EditableKind, DiagramWriter> = {
  flow: writeFlowchart,
  state: writeStateDiagram,
  class: writeClassDiagram,
  er: writeEntityDiagram,
  seq: writeSequenceDiagram,
  mind: writeMindmap,
}

export const writerOf = (kind: EditableKind) => WRITERS[kind]
