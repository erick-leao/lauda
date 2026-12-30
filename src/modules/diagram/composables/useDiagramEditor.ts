// Monta o editor de diagramas: cada composable cuida de uma parte e recebe as de que precisa.
import { inject, onMounted, provide, shallowRef, watch, type InjectionKey } from 'vue'
import { ACCENT } from '@/config/theme'
import { useAppStore } from '@/stores/app.store'
import type { LinkTarget, NewDetail } from '../types/diagram-editor.types'
import { useCanvasPointer } from './useCanvasPointer'
import { useCreation } from './useCreation'
import { useDiagramChanges } from './useDiagramChanges'
import { useDiagramDrawing } from './useDiagramDrawing'
import { useDiagramHistory } from './useDiagramHistory'
import { useDiagramKeyboard } from './useDiagramKeyboard'
import { useEditorState } from './useEditorState'
import { useNotices } from './useNotices'
import { useOptionPanel } from './useOptionPanel'
import { usePanelPlace } from './usePanelPlace'
import { usePositions } from './usePositions'
import { useReadingTooltips } from './useReadingTooltips'
import { useSelectionActions } from './useSelectionActions'
import { useSelectionBar } from './useSelectionBar'
import { useTextEditing } from './useTextEditing'
import { useViewport } from './useViewport'

export interface DiagramEditorOptions {
  source: string
  /** já abre no modo de editar */
  canEdit: boolean
  /** os outros documentos da pasta, para os links dos objetos */
  documents: () => LinkTarget[]
  resolveImage: (url: string) => string | undefined
  onChange: (source: string) => void
  /** abre o link de um objeto */
  onFollow: (url: string) => void
  /** põe no documento um diagrama novo, que mostra um objeto por dentro */
  onDetail: (detail: NewDetail) => void
  onClose: () => void
}

function createDiagramEditor(options: DiagramEditorOptions) {
  const { documents, resolveImage, onFollow, onDetail, onClose } = options
  const app = useAppStore()
  const root = shallowRef<HTMLElement | null>(null)
  const focusEditor = () => root.value?.focus({ preventScroll: true })

  const history = useDiagramHistory(options)
  const drawing = useDiagramDrawing(() => ({ dark: app.theme === 'dark', accent: ACCENT, resolveImage }))
  const viewport = useViewport(drawing, history)
  const state = useEditorState(drawing, options.canEdit && !history.isVisual.value)
  const notices = useNotices({ history, drawing, state, viewport })
  const editing = useTextEditing(drawing, viewport)
  const changes = useDiagramChanges({ history, drawing, viewport, state, notices, editing })
  const positions = usePositions({ drawing, viewport, state, notices, changes })
  const creation = useCreation({ history, drawing, viewport, state, changes, positions })
  const actions = useSelectionActions({
    history,
    drawing,
    state,
    notices,
    editing,
    changes,
    onFollow,
    onDetail,
  })
  const { bar } = useSelectionBar({ drawing, viewport, state, editing, positions, creation, actions })
  const { content: panelContent } = useOptionPanel({ drawing, state, positions, creation, actions })
  const placePanel = usePanelPlace(state, viewport, { bar })
  const pointer = useCanvasPointer({
    history,
    drawing,
    viewport,
    state,
    notices,
    editing,
    changes,
    creation,
    positions,
    actions,
    focusEditor,
    onFollow,
  })
  const onKeyDown = useDiagramKeyboard({ history, drawing, viewport, state, changes, creation, actions, onClose })
  useReadingTooltips(history, drawing)

  onMounted(async () => {
    focusEditor()
    await changes.redraw({ fits: true })
    // sem desenho, sobra ver o código, que mostra o erro embaixo
    if (drawing.error.value) state.isCodeOpen.value = true
  })
  watch(
    () => app.theme,
    () => changes.redraw(),
  )

  return {
    root,
    focusEditor,
    documents,
    history,
    drawing,
    viewport,
    state,
    notices,
    editing,
    changes,
    positions,
    creation,
    actions,
    bar,
    panelContent,
    placePanel,
    pointer,
    onKeyDown,
  }
}

export type DiagramEditorParts = ReturnType<typeof createDiagramEditor>

const DIAGRAM_EDITOR: InjectionKey<DiagramEditorParts> = Symbol('diagram-editor')

/** o editor, para a tela que o contém; as partes dela o recebem com useDiagramParts */
export function useDiagramEditor(options: DiagramEditorOptions) {
  const editor = createDiagramEditor(options)
  provide(DIAGRAM_EDITOR, editor)
  return editor
}

export function useDiagramParts() {
  const editor = inject(DIAGRAM_EDITOR)
  if (!editor) throw new Error('fora do editor de diagramas')
  return editor
}
