// Mantém o que está na tela igual ao que está guardado e leva a pessoa ao lugar certo de cada documento.
import { nextTick, watch } from 'vue'
import { useDocumentsStore, type Arrival } from '@/modules/workspace'
import { highlightMarkdown } from '@/modules/markdown'
import { useAppStore } from '@/stores/app.store'
import { slug } from '@/utils/text'
import { emptyParagraph } from '@/utils/dom'
import { moveOffset } from '../services/caret-offset'
import { placeCaret } from '../services/selection'
import { useEditorStore } from '../stores/editor.store'
import type { FormatTracker } from './useActiveFormats'
import type { EditorSurface } from './useEditorSurface'
import type { InsertionPoint } from './useInsertionPoint'
import type { useScrollSync } from './useScrollSync'
import type { VisualDocument } from './useVisualDocument'

interface Parts {
  insertion: InsertionPoint
  tracker: FormatTracker
  content: VisualDocument
  scroll: ReturnType<typeof useScrollSync>
  /** as ferramentas que flutuam sobre o texto deixam de valer */
  hideTools: () => void
}

export function useEditorSync(surface: EditorSurface, { insertion, tracker, content, scroll, hideTools }: Parts) {
  const { visual, visualScroller, source, sourceColors, sourceScroller } = surface
  const app = useAppStore()
  const documents = useDocumentsStore()
  const editor = useEditorStore()

  // ---- o texto dos dois lados

  let coloredSource: string | null = null

  /** o texto mudou por fora com a pessoa no Código: o cursor continua no mesmo lugar */
  function replaceSource(field: HTMLTextAreaElement, markdown: string) {
    const { value: before, selectionStart, selectionEnd } = field
    field.value = markdown
    if (document.activeElement === field)
      field.setSelectionRange(moveOffset(before, markdown, selectionStart), moveOffset(before, markdown, selectionEnd))
  }

  function renderSource() {
    if (!source.value || !sourceColors.value) {
      coloredSource = null
      return
    }
    const markdown = documents.content
    if (source.value.value !== markdown) replaceSource(source.value, markdown)
    if (coloredSource === markdown) return
    sourceColors.value.innerHTML = highlightMarkdown(markdown)
    coloredSource = markdown
  }

  // ---- a rolagem de cada documento

  /** onde a pessoa estava em cada documento, para o Voltar e o Avançar */
  let positions = new Map<string, number>()
  const scroller = () => visualScroller.value ?? sourceScroller.value

  watch(
    () => documents.path,
    (_, before) => {
      positions.set(before, scroller()?.scrollTop ?? 0)
      hideTools()
    },
    { flush: 'sync' },
  )

  // um documento que mudou de nome continua na mesma altura
  watch(
    () => documents.relocation,
    (relocation) => {
      if (relocation) positions = new Map([...positions].map(([path, top]) => [relocation.pathOf(path), top]))
    },
    { flush: 'sync' },
  )

  function scrollBothTo(top: number) {
    if (visualScroller.value) visualScroller.value.scrollTop = top
    if (sourceScroller.value) sourceScroller.value.scrollTop = top
  }

  function goToTarget({ line, anchor }: Arrival) {
    const index =
      line != null
        ? editor.headings.findIndex((heading) => heading.line === line)
        : anchor
          ? editor.headings.findIndex((heading) => slug(heading.text) === slug(anchor))
          : -1
    if (index >= 0) scroll.goToHeading(index)
  }

  /** o documento novo já espera o texto */
  function focusEnd() {
    const element = visual.value
    if (element) {
      element.focus({ preventScroll: true })
      let last = element.lastElementChild
      if (last?.nodeName !== 'P') {
        last = emptyParagraph()
        element.append(last)
      }
      placeCaret(last!)
      tracker.sync()
    } else if (source.value) {
      const { length } = source.value.value
      source.value.focus()
      source.value.setSelectionRange(length, length)
    }
  }

  let shownPath = ''
  let shownLoad = -1
  let shownArrival: Arrival | null = null

  function arrive(arrival: Arrival) {
    const isOtherDocument = documents.path !== shownPath || documents.loadCount !== shownLoad
    shownPath = documents.path
    shownLoad = documents.loadCount
    if (isOtherDocument) scrollBothTo(arrival.keepsScroll ? (positions.get(documents.path) ?? 0) : 0)
    if (arrival === shownArrival) return
    shownArrival = arrival
    editor.currentHeading = 0
    editor.formats = {}
    goToTarget(arrival)
    if (arrival.focusEnd) focusEnd()
  }

  watch(
    [
      () => documents.content,
      () => documents.path,
      () => documents.documents.length,
      () => documents.loadCount,
      () => documents.arrival,
      () => documents.relocation,
      () => app.theme,
      visual,
      source,
    ],
    () => {
      content.render()
      renderSource()
      arrive(documents.arrival)
    },
    { flush: 'post', immediate: true },
  )
  watch(
    () => documents.loadCount,
    () => positions.clear(),
  )

  // um arquivo só para leitura: o que a pessoa escreveu sai da tela
  watch(
    () => editor.refusals,
    () => {
      content.discard()
      renderSource()
    },
    { flush: 'post' },
  )

  watch(
    () => editor.requestedHeading,
    (request) => {
      if (request) scroll.goToHeading(request.index)
    },
  )

  watch(
    () => editor.mode,
    async (mode) => {
      insertion.setPane(null)
      hideTools()
      app.popover = null
      editor.formats = {}
      await nextTick()
      const pane = mode === 'code' ? 'source' : 'visual'
      scroll.setLeader(pane)
      scroll.onScroll(pane)
    },
  )

  // ---- o editor de diagramas cobre o texto; ao fechar, tudo volta à mesma altura

  /** null: a pessoa foi de um diagrama a outro pelos links, e a altura de antes já não serve */
  let kept: { visual?: number; source?: number } | null = null
  let shownWithDiagram: Arrival | null = null

  function restoreScroll(lastDiagram: number) {
    if (!kept) {
      scroll.goToDiagram(lastDiagram)
      return
    }
    if (visualScroller.value && kept.visual !== undefined) visualScroller.value.scrollTop = kept.visual
    if (sourceScroller.value && kept.source !== undefined) sourceScroller.value.scrollTop = kept.source
  }

  watch(
    () => app.openDiagram,
    (open, before) => {
      const { arrival } = documents
      if (open) {
        shownWithDiagram = arrival
        // é o mesmo diagrama, num documento que mudou de nome
        if (open.id === before?.id) return
        if (!before) hideTools()
        kept = before ? null : { visual: visualScroller.value?.scrollTop, source: sourceScroller.value?.scrollTop }
        return
      }
      // o diagrama saiu da frente para mostrar o lugar que um link aponta
      if (arrival !== shownWithDiagram) return
      const restore = () => restoreScroll(before!.index)
      restore()
      // os desenhos mudam de altura quando chegam
      requestAnimationFrame(() => requestAnimationFrame(restore))
    },
  )
}
