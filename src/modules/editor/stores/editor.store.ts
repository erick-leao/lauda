// O que o resto do app precisa saber do editor: o modo, os títulos, o que está ligado na barra e o histórico de mudanças.
import { defineStore } from 'pinia'
import { computed, ref, shallowRef, watch } from 'vue'
import { isVsCode } from '@/config/platform'
import { headingsOf } from '@/modules/markdown'
import { useDocumentsStore, useFolderStore } from '@/modules/workspace'
import { useAppStore, type DiagramPlace } from '@/stores/app.store'
import { diagramSourceOf, replaceDiagramSource } from '../services/source-fences'
import type { ActiveFormats, EditorMode } from '../types/editor.types'

/** o que se escreve sem parar por mais tempo que isto é desfeito de uma vez */
const TYPING_PAUSE = 700

interface History {
  past: string[]
  future: string[]
  changedAt: number
}

export const useEditorStore = defineStore('editor', () => {
  const app = useAppStore()
  const documents = useDocumentsStore()
  const folder = useFolderStore()

  const mode = ref<EditorMode>('visual')
  const showsVisual = computed(() => mode.value !== 'code')
  const showsSource = computed(() => mode.value !== 'visual')

  const formats = shallowRef<ActiveFormats>({})
  /** o texto do modo Visual já rolou por trás do topo */
  const isScrolled = ref(false)
  const hasHeaderLine = computed(() => showsSource.value || isScrolled.value)

  const headings = computed(() => headingsOf(documents.content))
  /** o título em que a pessoa está lendo */
  const currentHeading = ref(0)
  /** pedido para rolar até um título; o editor observa */
  const requestedHeading = shallowRef<{ index: number } | null>(null)

  function goToHeading(index: number) {
    requestedHeading.value = { index }
  }

  // ---- as mudanças e o desfazer, por documento

  let histories = new Map<string, History>()
  /** conta as mudanças recusadas, de um arquivo só para leitura: o editor volta a mostrar o que está guardado */
  const refusals = ref(0)
  watch(
    () => documents.loadCount,
    () => {
      histories = new Map()
    },
    { flush: 'sync' },
  )

  // um documento que mudou de nome leva as mudanças dele, e desfazer não traz de volta um link antigo
  watch(
    () => documents.relocation,
    (relocation) => {
      if (!relocation) return
      const { pathOf, relink } = relocation
      histories = new Map(
        [...histories].map(([path, { past, future, changedAt }]) => {
          const update = (content: string) => relink(path, content)
          return [pathOf(path), { past: past.map(update), future: future.map(update), changedAt }]
        }),
      )
      const { openDiagram } = app
      if (openDiagram) {
        const moved = <Place extends DiagramPlace>(place: Place): Place => ({ ...place, path: pathOf(place.path) })
        app.openDiagram = { ...moved(openDiagram), trail: openDiagram.trail.map(moved) }
      }
    },
    { flush: 'sync' },
  )

  function historyOf(path: string) {
    let history = histories.get(path)
    if (!history) histories.set(path, (history = { past: [], future: [], changedAt: 0 }))
    return history
  }

  function put(content: string) {
    const isAccepted = folder.edit(documents.path, content)
    if (!isAccepted) refusals.value++
    return isAccepted
  }

  /** guarda o texto novo; com isStep ele é desfeito sozinho, sem se juntar ao que foi digitado antes */
  function save(content: string, { isStep = false } = {}) {
    const before = documents.content
    if (content === before) return
    if (!put(content)) return
    const history = historyOf(documents.path)
    const now = Date.now()
    if (isStep || now - history.changedAt > TYPING_PAUSE || !history.past.length) history.past.push(before)
    history.changedAt = isStep ? 0 : now
    history.future = []
  }

  /** no VS Code a história é dele: o Lauda pede o passo e vê o que mudou */
  async function travelInVsCode(direction: 'undo' | 'redo') {
    const before = documents.content
    await folder.travel(direction)
    const after = documents.content
    return before === after ? null : { before, after }
  }

  /** desfaz ou refaz; devolve o texto de antes e o de agora, ou null se não há o que fazer */
  async function travel(direction: 'undo' | 'redo') {
    if (isVsCode) return travelInVsCode(direction)
    const history = historyOf(documents.path)
    const [from, to] = direction === 'undo' ? [history.past, history.future] : [history.future, history.past]
    const after = from.pop()
    if (after === undefined) return null
    const before = documents.content
    to.push(before)
    history.changedAt = 0
    put(after)
    return { before, after }
  }

  // ---- os diagramas do documento, no editor de diagramas

  let openedDiagrams = 0

  /** expande o diagrama só para ver; um que acaba de nascer já abre para editar */
  function openDiagram(index: number, { canEdit = false, trail = [] as DiagramPlace[] } = {}) {
    const source = diagramSourceOf(documents.content, index)
    if (source === undefined) return
    app.popover = null
    app.openDiagram = { id: ++openedDiagrams, path: documents.path, index, source, canEdit, trail }
  }

  function changeDiagram(source: string) {
    if (app.openDiagram?.path !== documents.path) return
    save(replaceDiagramSource(documents.content, app.openDiagram.index, source), { isStep: true })
  }

  return {
    mode,
    showsVisual,
    showsSource,
    formats,
    isScrolled,
    hasHeaderLine,
    headings,
    currentHeading,
    requestedHeading,
    goToHeading,
    refusals,
    save,
    travel,
    openDiagram,
    changeDiagram,
  }
})
