// O estado que é de todos: a janela, o tema, os painéis e o que está aberto por cima do documento.
// Um módulo pede algo a outro que ele não conhece deixando a intenção aqui.
import { defineStore } from 'pinia'
import { computed, ref, shallowRef, watch } from 'vue'
import { isVsCode } from '@/config/platform'
import { DEFAULT_LOOK, OUTLINE_FROM, TAB_OUTLINE_FROM, TAB_WIDE_FROM, WIDE_FROM } from '@/config/theme'
import type { ReadingLook, Theme } from '@/types/reading.types'
import { preferences } from '@/services/storage/preferences'

/** só um painel flutuante fica aberto por vez */
export type Popover = 'look' | 'table' | 'image' | 'diagram' | 'more' | 'formula' | 'language' | 'new-item' | 'item'

/** uma pergunta embaixo do documento, com um botão para aceitar */
export interface Question {
  text: string
  confirm: string
  onConfirm: () => void
}

/** onde está um diagrama: o documento e a posição entre os diagramas dele */
export interface DiagramPlace {
  path: string
  index: number
}

/** um diagrama do documento, aberto no editor de diagramas */
export interface OpenDiagram extends DiagramPlace {
  /** muda a cada diagrama aberto, e não quando o documento dele muda de nome */
  id: number
  /** os diagramas por onde a pessoa passou até chegar nele, de link em link */
  trail: DiagramPlace[]
  source: string
  /** abre no modo de editar, e não só para ver */
  canEdit: boolean
}

const preferredTheme = (): Theme => (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')

export const useAppStore = defineStore('app', () => {
  const windowWidth = ref(window.innerWidth)
  const isWide = computed(() => windowWidth.value >= (isVsCode ? TAB_WIDE_FROM : WIDE_FROM))
  const hasRoomForOutline = computed(() => windowWidth.value >= (isVsCode ? TAB_OUTLINE_FROM : OUTLINE_FROM))

  const theme = ref<Theme>(preferences.get('theme') ?? preferredTheme())
  const look = ref<ReadingLook>(preferences.getLook() ?? DEFAULT_LOOK)
  watch(theme, (value) => preferences.set('theme', value), { immediate: true })
  watch(look, preferences.setLook)
  /** as linhas animadas dos diagramas se mexem */
  const hasMovingLines = ref(preferences.get('linhas') ?? true)
  watch(hasMovingLines, (value) => preferences.set('linhas', value))

  const isHomeOpen = ref(true)
  const homeError = ref<string | null>(null)
  const isSearchOpen = ref(false)
  const isSettingsOpen = ref(false)
  const openDiagram = shallowRef<OpenDiagram | null>(null)
  const popover = ref<Popover | null>(null)
  /** aviso embaixo do documento; a pergunta, se houver, aparece no lugar dele */
  const notice = ref<string | null>(null)
  const question = shallowRef<Question | null>(null)

  /** null: a pessoa ainda não escolheu, vale o que cabe na janela */
  const sidebarChoice = ref<boolean | null>(null)
  const isSidebarOpen = computed(() => sidebarChoice.value ?? isWide.value)

  /** as configurações abrem por cima do que estiver na tela; o resto que flutua se fecha */
  function openSettings() {
    isSearchOpen.value = false
    popover.value = null
    isSettingsOpen.value = true
  }

  function toggleTheme() {
    theme.value = theme.value === 'dark' ? 'light' : 'dark'
  }

  function togglePopover(name: Popover) {
    popover.value = popover.value === name ? null : name
  }

  function toggleSidebar() {
    sidebarChoice.value = !isSidebarOpen.value
  }

  function goHome() {
    isHomeOpen.value = true
    isSettingsOpen.value = false
    popover.value = null
    notice.value = null
    question.value = null
    if (!isWide.value) sidebarChoice.value = false
  }

  /** fecha o que está por cima do documento; diz se havia algo */
  function dismiss() {
    if (isSettingsOpen.value) {
      isSettingsOpen.value = false
      return true
    }
    if (isSearchOpen.value) {
      isSearchOpen.value = false
      return true
    }
    if (!popover.value && !notice.value && !question.value) return false
    popover.value = null
    notice.value = null
    question.value = null
    return true
  }

  return {
    windowWidth,
    isWide,
    hasRoomForOutline,
    theme,
    look,
    hasMovingLines,
    isHomeOpen,
    homeError,
    isSearchOpen,
    isSettingsOpen,
    openDiagram,
    popover,
    notice,
    question,
    sidebarChoice,
    isSidebarOpen,
    openSettings,
    toggleTheme,
    togglePopover,
    toggleSidebar,
    goHome,
    dismiss,
  }
})
