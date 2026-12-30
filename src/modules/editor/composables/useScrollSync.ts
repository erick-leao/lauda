// A rolagem: os dois lados andam juntos no modo Dividido, e o sumário acompanha o que está na tela.
import { useDocumentsStore } from '@/modules/workspace'
import { diagramFencesOf } from '../services/source-fences'
import { useEditorStore } from '../stores/editor.store'
import type { Pane } from '../types/editor.types'
import type { EditorSurface } from './useEditorSurface'

const HEADINGS = 'h1,h2,h3'
/** um título conta como lido quando chega a esta distância do topo */
const READING_LINE = 90
/** quanto espaço fica em cima do título ao ir até ele */
const HEADING_MARGIN = 32
/** ao ir até um título, a rolagem que isso provoca não muda o título escolhido */
const SETTLE_TIME = 150
const HEADER_LINE_FROM = 6

export function useScrollSync(surface: EditorSurface) {
  const { visual, visualScroller, sourceColors, sourceScroller } = surface
  const documents = useDocumentsStore()
  const editor = useEditorStore()
  let isSettling = false
  let timer: ReturnType<typeof setTimeout> | undefined
  /** o lado em que está o mouse: é ele que manda */
  let leader: Pane | null = null

  function setLeader(pane: Pane) {
    leader = pane
  }

  const scrollerOf = (pane: Pane) => (pane === 'visual' ? visualScroller.value : sourceScroller.value)

  /** os títulos do documento como aparecem em cada lado */
  function headingElements(pane: Pane): (Element | undefined)[] {
    if (pane === 'visual') return [...visual.value!.querySelectorAll(HEADINGS)]
    return editor.headings.map(({ line }) => sourceColors.value!.children[line])
  }

  function follow(from: HTMLElement, to: HTMLElement) {
    const progress = from.scrollTop / Math.max(1, from.scrollHeight - from.clientHeight)
    to.scrollTop = progress * (to.scrollHeight - to.clientHeight)
  }

  function onScroll(pane: Pane) {
    if (pane === 'visual') editor.isScrolled = visualScroller.value!.scrollTop > HEADER_LINE_FROM
    if (isSettling) return
    const scroller = scrollerOf(pane)
    const other = scrollerOf(pane === 'visual' ? 'source' : 'visual')
    if (!scroller || (other && leader !== pane)) return
    if (other) follow(scroller, other)

    const line = scroller.getBoundingClientRect().top + READING_LINE
    editor.currentHeading = Math.max(
      0,
      headingElements(pane).findLastIndex((heading) => heading && heading.getBoundingClientRect().top <= line),
    )
  }

  function scrollTo(scroller: HTMLElement | null, element: Element | undefined) {
    if (!scroller || !element) return
    const distance = element.getBoundingClientRect().top - scroller.getBoundingClientRect().top
    scroller.scrollTop += distance - HEADING_MARGIN
  }

  function goToHeading(index: number) {
    if (!editor.headings[index]) return
    if (visual.value) {
      const heading = headingElements('visual')[index]
      const fold = heading?.closest('details')
      if (fold) fold.open = true
      scrollTo(visualScroller.value, heading)
    }
    if (sourceColors.value) scrollTo(sourceScroller.value, headingElements('source')[index])
    clearTimeout(timer)
    isSettling = true
    timer = setTimeout(() => {
      isSettling = false
    }, SETTLE_TIME)
    editor.currentHeading = index
  }

  /** o diagrama nesta posição, nos dois lados */
  function goToDiagram(index: number) {
    if (visual.value) scrollTo(visualScroller.value, visual.value.querySelectorAll('.mm')[index])
    const line = diagramFencesOf(documents.content)[index]?.from
    if (sourceColors.value && line !== undefined) scrollTo(sourceScroller.value, sourceColors.value.children[line])
  }

  return { setLeader, onScroll, goToHeading, goToDiagram }
}
