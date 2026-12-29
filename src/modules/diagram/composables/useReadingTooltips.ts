import { watch } from 'vue'
import { attachTooltips } from '@/modules/mermaid'
import type { DiagramDrawing } from './useDiagramDrawing'
import type { DiagramHistory } from './useDiagramHistory'

/** no modo de só ver, os objetos mostram a dica e o link, como no documento */
export function useReadingTooltips(history: DiagramHistory, { host }: DiagramDrawing) {
  watch([host, history.canEdit], ([box, canEdit], _, onCleanup) => {
    if (box && !canEdit) onCleanup(attachTooltips(box))
  })
}
