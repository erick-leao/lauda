// Os avisos no alto do desenho.
import { computed, onScopeDispose, ref, shallowRef } from 'vue'
import { t } from '@/config/i18n'
import { hasGroups } from '../services/node-options'
import { positionModeOf } from '../services/placement'
import type { DiagramDrawing } from './useDiagramDrawing'
import type { DiagramHistory } from './useDiagramHistory'
import type { EditorState } from './useEditorState'
import type { ViewportControls } from './useViewport'

const DURATION = 6000

export type Notices = ReturnType<typeof useNotices>

interface Parts {
  history: DiagramHistory
  drawing: DiagramDrawing
  state: EditorState
  viewport: ViewportControls
}

export function useNotices({ history, drawing, state, viewport }: Parts) {
  const message = shallowRef<{ text: string; canUndo: boolean } | null>(null)
  /** a dica de uso, até a primeira mudança */
  const showsTip = ref(true)
  const hasMovedByHand = ref(false)
  let timer: ReturnType<typeof setTimeout> | undefined
  onScopeDispose(() => clearTimeout(timer))

  function say(text: string, { canUndo = true } = {}) {
    clearTimeout(timer)
    message.value = { text, canUndo }
    timer = setTimeout(() => (message.value = null), DURATION)
  }

  /** a posição livre só vale no Lauda: quem moveu um objeto pela primeira vez precisa saber */
  const warnsAboutPosition = computed(() => hasMovedByHand.value && positionModeOf(drawing.diagram.value) === 'free')

  const tip = computed(() => {
    if (!history.canEdit.value) return t('Arraste para andar pelo desenho. Para mudar algo, clique em Editar.')
    if (!history.isVisual.value) return t('Este tipo muda pelo código ao lado. O desenho acompanha.')
    if (history.kind.value.id === 'mind') return t('Passe o mouse sobre uma ideia e clique na seta para criar um ramo.')
    if (history.kind.value.id === 'c4')
      return t('Puxe as setas para ligar ou criar. No Link, um objeto ganha o próprio diagrama.')
    return hasGroups(history.kind.value.id) && viewport.isRoomy.value
      ? t('Puxe as setas de um objeto ou grupo para ligar ou criar. Shift e clique escolhe vários.')
      : t('Puxe as setas de um objeto ou grupo para ligar ou criar.')
  })

  const shown = computed(() => {
    if (!drawing.bounds.value || warnsAboutPosition.value) return null
    if (message.value) return message.value
    // com o código aberto, o erro aparece embaixo dele
    if (drawing.error.value && !state.isCodeOpen.value) return { text: drawing.error.value, canUndo: false }
    return showsTip.value && !state.ghost.value ? { text: tip.value, canUndo: false } : null
  })

  return { message, showsTip, hasMovedByHand, warnsAboutPosition, shown, say }
}
