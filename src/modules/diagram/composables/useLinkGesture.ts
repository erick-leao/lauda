// Puxar uma seta: cria uma ligação ou muda a ponta de uma que já existe.
import { connect, edgesOf, END_ID, START_ID, type Diagram, type EdgeItem } from '@/modules/mermaid'
import type { CanvasPoint, Gesture, LinkOrigin } from '../types/diagram-editor.types'
import type { Creation } from './useCreation'
import type { DiagramChanges } from './useDiagramChanges'
import type { DiagramDrawing } from './useDiagramDrawing'
import type { EditorState } from './useEditorState'
import type { HitTest } from './useHitTest'
import type { Notices } from './useNotices'

interface Parts {
  drawing: DiagramDrawing
  state: EditorState
  notices: Notices
  hitTest: HitTest
  changes: DiagramChanges
  creation: Creation
}

/** voltar ao próprio objeto só faz um laço se o ponteiro se afastou */
const LOOP_DISTANCE = 30

export function useLinkGesture({ drawing, state, notices, hitTest, changes, creation }: Parts) {
  const canLoop = () => /flow|state|class|seq/.test(creation.kind.value)

  function pull(origin: LinkOrigin, start: CanvasPoint): Gesture {
    const { from, y } = origin
    const targetAt = (point: CanvasPoint) => hitTest.nodeAt(point.inDrawing, { isDropping: true, from })
    const follow = (point: CanvasPoint, target: string | null) => {
      state.ghost.value = { type: 'link', origin, pointer: point.inDrawing, target }
    }
    return {
      move(point) {
        follow(point, targetAt(point))
        state.clearHover()
        notices.showsTip.value = false
      },
      drop(point) {
        const target = targetAt(point)
        if (!target) {
          // no vazio: escolhe o que criar ali
          follow(point, null)
          creation.choose(origin, point, point.inDrawing)
          return
        }
        const distance = Math.hypot(point.x - start.x, point.y - start.y)
        if (target === from && !(distance > LOOP_DISTANCE && !drawing.isGroup(target) && canLoop())) {
          state.ghost.value = null
          return
        }
        changes.change((diagram) => creation.placeMessage(diagram, connect(diagram, from, target), y), { anchor: from })
      },
      click() {
        state.ghost.value = null
        creation.choose(origin, start, null)
      },
    }
  }

  /** no C4, duas ligações na mesma direção seriam desenhadas como uma só */
  const isRepeated = (diagram: Diagram, { from, to }: EdgeItem, index: number) =>
    diagram.kind === 'c4' && edgesOf(diagram).some((edge, i) => i !== index && edge.from === from && edge.to === to)

  function moveEnd(index: number, end: 'from' | 'to'): Gesture {
    const other = () => edgesOf(drawing.diagram.value!)[index]?.[end === 'from' ? 'to' : 'from']
    const targetAt = (point: CanvasPoint) => hitTest.nodeAt(point.inDrawing, { isDropping: true, from: other() })
    return {
      move(point) {
        state.ghost.value = { type: 'edge-end', index, end, pointer: point.inDrawing, target: targetAt(point) }
        state.clearHover()
        notices.showsTip.value = false
      },
      drop(point) {
        const target = targetAt(point)
        state.ghost.value = null
        if (!target) return
        changes.change((diagram) => {
          // nada sai do fim nem chega ao começo
          const isAllowed = target !== (end === 'from' ? END_ID : START_ID)
          const moved = { ...edgesOf(diagram)[index], [end]: target }
          if (isAllowed && !isRepeated(diagram, moved, index)) edgesOf(diagram)[index][end] = target
          return index
        })
      },
    }
  }

  return { pull, moveEnd }
}
