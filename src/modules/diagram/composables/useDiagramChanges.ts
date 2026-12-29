// Toda mudança passa por aqui: muda o código, guarda o passo para desfazer e desenha de novo.
import { nextTick } from 'vue'
import {
  edgesOf,
  parseDiagram,
  setText,
  writeDiagram,
  convertDiagram,
  type Diagram,
  type KindId,
} from '@/modules/mermaid'
import { t } from '@/config/i18n'
import { freezePositions } from '../services/placement'
import type { Selection } from '../types/diagram-editor.types'
import type { DiagramDrawing } from './useDiagramDrawing'
import type { DiagramHistory } from './useDiagramHistory'
import type { EditorState } from './useEditorState'
import type { Notices } from './useNotices'
import type { TextEditing } from './useTextEditing'
import type { ViewportControls } from './useViewport'

/** o objeto (pelo nome) ou a ligação (pela posição) que fica em destaque depois da mudança */
type Result = string | number | Selection | undefined | void

export interface RedrawOptions {
  /** este objeto não sai do lugar na tela, mesmo que o Mermaid arrume tudo de novo */
  anchor?: string
  /** o que fica escolhido; sem isto, a escolha não muda, e null a desfaz */
  selection?: Selection | null
  /** abre o texto do que ficou escolhido */
  editsText?: boolean
  fits?: boolean
}

export type DiagramChanges = ReturnType<typeof useDiagramChanges>

interface Parts {
  history: DiagramHistory
  drawing: DiagramDrawing
  viewport: ViewportControls
  state: EditorState
  notices: Notices
  editing: TextEditing
}

function selectionFrom(result: Result): Selection | undefined {
  if (typeof result === 'number') return { type: 'edge', index: result }
  if (typeof result === 'string') return { type: 'node', id: result }
  return result || undefined
}

export function useDiagramChanges({ history, drawing, viewport, state, notices, editing }: Parts) {
  async function redraw({ anchor, selection, editsText, fits }: RedrawOptions = {}) {
    const show = await drawing.prepare(history.source.value)
    if (!show) return
    const before = anchor ? drawing.boxes.value[anchor] : undefined
    const showedAll = viewport.showsAll()
    show()

    const after = anchor ? drawing.boxes.value[anchor] : undefined
    const { scale } = viewport.view.value
    if (before && after) viewport.moveBy((before.x - after.x) * scale, (before.y - after.y) * scale)

    if (selection !== undefined) state.selection.value = selection
    if (editsText && selection && selection.type !== 'many') editing.open(selection)
    state.forgetMissing()

    if (fits || (showedAll && !viewport.showsAll())) viewport.fit()
    else if (selection?.type === 'node') viewport.reveal(selection.id)
  }

  /** sai do modo de só ver */
  async function startEditing() {
    const showedAll = viewport.showsAll()
    history.canEdit.value = true
    if (!history.isVisual.value) state.isCodeOpen.value = true
    notices.showsTip.value = true
    // a lista de objetos e o código ocupam uma parte da área
    await nextTick()
    if (showedAll) viewport.fit()
  }

  /** troca o código inteiro */
  function replace(source: string, options?: RedrawOptions) {
    history.save(source)
    return redraw(options)
  }

  /** muda o diagrama; o que a função devolver fica escolhido */
  function change(edit: (diagram: Diagram) => Result, options: RedrawOptions = {}) {
    const diagram = parseDiagram(history.source.value)
    const selection = selectionFrom(edit(diagram)) ?? options.selection
    state.panel.value = null
    state.ghost.value = null
    notices.showsTip.value = false
    notices.message.value = null
    return replace(writeDiagram(diagram), { ...options, selection })
  }

  function travel(hasMoved: boolean) {
    if (!hasMoved) return
    state.panel.value = null
    state.ghost.value = null
    editing.close({ isCancelled: true })
    notices.message.value = null
    if (!history.isVisual.value) state.isCodeOpen.value = true
    redraw({ selection: null })
  }

  /** as posições de agora passam a valer, e o Mermaid não arruma mais nada */
  const freeze = (diagram: Diagram) => freezePositions(diagram, drawing.boxes.value, drawing.isFolded)

  /** fecha o texto em edição e guarda o que mudou */
  function finishEditing(options?: { isCancelled?: boolean }) {
    const edited = editing.close(options)
    if (!edited) return
    const { selection, text } = edited
    if (selection.type === 'node') change((diagram) => setText(diagram, selection.id, text), { anchor: selection.id })
    else
      change((diagram) => {
        const edge = edgesOf(diagram)[selection.index]
        if (edge) edge.label = text
        return selection.index
      })
  }

  /** troca o tipo do diagrama aproveitando os objetos e as ligações */
  async function convertTo(kind: KindId) {
    state.menu.value = null
    if (kind === history.kind.value.id) return
    const wasVisual = history.isVisual.value
    const source = convertDiagram(history.source.value, kind)
    state.selection.value = null
    state.panel.value = null
    state.clearHover()
    editing.close({ isCancelled: true })
    const drawn = replace(source, { selection: null })
    state.isCodeOpen.value = !history.isVisual.value || (state.isCodeOpen.value && wasVisual)
    notices.say(t('Agora é {0}.', history.kind.value.name.toLowerCase()))
    await drawn
    viewport.fit()
  }

  return {
    redraw,
    startEditing,
    replace,
    change,
    freeze,
    finishEditing,
    convertTo,
    undo: () => travel(history.undo()),
    redo: () => travel(history.redo()),
  }
}
