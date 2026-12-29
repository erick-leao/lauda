import { onScopeDispose } from 'vue'
import type { DiagramChanges } from './useDiagramChanges'
import type { DiagramHistory } from './useDiagramHistory'

/** o desenho espera uma pausa curta na digitação */
const DELAY = 220

export type CodeEditing = ReturnType<typeof useCodeEditing>

/** o diagrama escrito à mão, no painel do código */
export function useCodeEditing(history: DiagramHistory, changes: DiagramChanges) {
  let timer: ReturnType<typeof setTimeout> | undefined

  /** o que foi digitado chega ao documento na hora, sem esperar a pausa */
  function flush() {
    if (timer === undefined) return
    clearTimeout(timer)
    timer = undefined
    history.announce()
  }
  onScopeDispose(flush)

  function type(source: string) {
    history.commit(source, { isTyping: true })
    clearTimeout(timer)
    timer = setTimeout(() => {
      flush()
      changes.redraw({ selection: null })
    }, DELAY)
  }

  return { type, flush }
}
