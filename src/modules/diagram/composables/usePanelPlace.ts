// Onde o painel se abre: junto da barra ou do ponto em que o objeto novo vai nascer, sem sair da área.
import { computed } from 'vue'
import type { PanelContent } from '../types/diagram-editor.types'
import type { EditorState } from './useEditorState'
import type { SelectionBar } from './useSelectionBar'
import type { ViewportControls } from './useViewport'

const MARGIN = 8
const OPTION_HEIGHT = 42

export interface PanelSize {
  width: number
  height: number
}

/** o tamanho do painel antes de ele ir para a tela, pelo que há nele */
export function sizeOfContent({ layout, columns, sections, stepper, help }: PanelContent, canvasWidth: number) {
  const height = sections.reduce(
    (total, { title, options }) => total + (title ? 34 : 0) + Math.ceil(options.length / columns) * OPTION_HEIGHT,
    44 + (stepper ? 48 : 0) + (help ? 66 : 0),
  )
  if (layout === 'colors') return { width: 284, height }
  if (layout === 'icons') return { width: 238, height }
  const widths: Record<number, number> = { 1: 236, 2: 356, 3: Math.min(640, canvasWidth - 2 * MARGIN) }
  return { width: widths[columns], height }
}

export type PanelPlace = ReturnType<typeof usePanelPlace>

export function usePanelPlace(state: EditorState, viewport: ViewportControls, { bar }: SelectionBar) {
  return (size: () => PanelSize) =>
    computed(() => {
      const { width: canvasWidth, height: canvasHeight } = viewport.size
      const { width } = size()
      const height = Math.min(canvasHeight - 24, size().height)
      const panel = state.panel.value
      let x: number
      let y: number
      if (panel?.type === 'new') {
        x = panel.x + 14
        y = panel.y - 30
        if (x + width > canvasWidth - MARGIN) x = panel.x - width - 14
      } else {
        const anchor = bar.value
          ? { x: bar.value.x, y: bar.value.top + bar.value.height }
          : { x: canvasWidth / 2, y: 60 }
        x = anchor.x - width / 2
        y = anchor.y + 4
        const above = anchor.y - 54 - height
        if (y + height > canvasHeight - 12 && above > MARGIN) y = above
      }
      return {
        left: Math.max(MARGIN, Math.min(canvasWidth - width - MARGIN, x)) + 'px',
        top: Math.max(MARGIN, Math.min(canvasHeight - height - 12, y)) + 'px',
        maxHeight: canvasHeight - 20 + 'px',
      }
    })
}
