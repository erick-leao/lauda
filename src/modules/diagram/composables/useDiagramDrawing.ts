// O desenho na tela e as medidas dele, que todo o resto do editor usa.
import { onScopeDispose, ref, shallowRef } from 'vue'
import { t } from '@/config/i18n'
import {
  boxesOf,
  drawDiagram,
  isClosedGroup,
  isInside,
  MermaidUnavailableError,
  type Box,
  type Diagram,
  type DrawingMap,
  type DrawingOptions,
} from '@/modules/mermaid'
import type { EdgeGeometry } from '../types/diagram-editor.types'
import { addHitAreas, measureEdges } from '../services/edges'

export interface Bounds {
  x: number
  y: number
  width: number
  height: number
}

function errorMessage(error: unknown) {
  if (error instanceof MermaidUnavailableError) return t('Não foi possível carregar o desenho dos diagramas.')
  const line = error instanceof Error && error.message.match(/line (\d+)/)?.[1]
  return line
    ? t(
        'O código ainda não forma um diagrama: confira a linha {0}. O desenho mostra a última versão que funcionou.',
        line,
      )
    : t('O código ainda não forma um diagrama. O desenho mostra a última versão que funcionou.')
}

export type DiagramDrawing = ReturnType<typeof useDiagramDrawing>

export function useDiagramDrawing(options: () => DrawingOptions) {
  /** onde o Mermaid desenha */
  const host = shallowRef<HTMLElement | null>(null)
  /** o que está desenhado, que pode ser mais antigo que o código se ele tiver um erro */
  const diagram = shallowRef<Diagram | null>(null)
  const map = shallowRef<DrawingMap | null>(null)
  const boxes = shallowRef<Record<string, Box>>({})
  const edges = shallowRef<(EdgeGeometry | null)[]>([])
  const bounds = shallowRef<Bounds | null>(null)
  /** uma cópia do desenho para a visão geral */
  const overview = shallowRef<SVGSVGElement | null>(null)
  const error = ref<string | null>(null)

  let latest = 0
  onScopeDispose(() => latest++)

  function putOnScreen(show: Awaited<ReturnType<typeof drawDiagram>>, isLive: boolean) {
    const { svg, diagram: drawn, map: drawnMap } = show()
    if (!svg || !drawnMap) return
    const { x, y, width, height } = svg.viewBox.baseVal
    Object.assign(svg.style, {
      position: 'absolute',
      left: `${x}px`,
      top: `${y}px`,
      width: `${width}px`,
      height: `${height}px`,
      maxWidth: 'none',
    })
    diagram.value = drawn
    map.value = drawnMap
    boxes.value = boxesOf(svg, drawnMap)
    edges.value = measureEdges(svg, drawnMap)
    bounds.value = { x, y, width, height }
    error.value = null
    if (!isLive) overview.value = svg.cloneNode(true) as SVGSVGElement
    addHitAreas(drawnMap)
  }

  /**
   * Prepara o desenho e devolve a função que o põe na tela.
   * Devolve null se o código tem um erro ou se outro desenho foi pedido enquanto isso.
   */
  async function prepare(source: string, { isLive = false } = {}) {
    const turn = ++latest
    try {
      const show = await drawDiagram(host.value!, source, options())
      return turn === latest ? () => putOnScreen(show, isLive) : null
    } catch (reason) {
      if (turn === latest) error.value = errorMessage(reason)
      return null
    }
  }

  const isGroup = (id: string) => !!diagram.value?.groups.has(id)
  /** o grupo recolhido é desenhado como um objeto */
  const isFolded = (id: string) => {
    const element = map.value?.groups.get(id)
    return !!element && isClosedGroup(element)
  }
  const isInGroup = (id: string, group: string) => !!diagram.value && isInside(diagram.value, id, group)
  /** no mapa mental, o lado da ideia central em que o ramo está */
  const sideOf = (id: string) => (map.value?.nodes.get(id)?.dataset.side === 'l' ? 'left' : 'right')
  /** o nome que aparece no desenho */
  function nameOf(id: string) {
    const node = diagram.value?.nodes.get(id)
    return node ? node.text.split('\n')[0] || t('Objeto') : (diagram.value?.groups.get(id)?.title ?? '')
  }

  return {
    host,
    diagram,
    map,
    boxes,
    edges,
    bounds,
    overview,
    error,
    prepare,
    isGroup,
    isFolded,
    isInGroup,
    sideOf,
    nameOf,
  }
}
