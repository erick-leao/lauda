import { parseDiagram } from '../domain/diagram'
import type { Diagram } from '../types/mermaid.types'
import { replaceBrokenImages, resolveImages } from './diagram-images'
import type { DrawingMap } from './drawing/drawing-map'
import { finishDrawing } from './drawing/finish'
import { loadMermaid } from './mermaid.library'
import { mermaidConfig } from './mermaid.theme'

export interface DrawingOptions {
  dark: boolean
  accent: string
  /** o endereço de uma imagem da pasta aberta, para os objetos que são imagens */
  resolveImage?: (url: string) => string | undefined
  /** um desenho à parte: as setas são achadas pelo id, e as do desenho igual que está na tela somem na impressão */
  isForPaper?: boolean
}

export interface Drawing {
  svg: SVGSVGElement | null
  diagram: Diagram
  map: DrawingMap | null
}

/** os desenhos prontos, por código e cores: trocar de documento e voltar não desenha de novo */
const cache = new Map<string, string>()
let count = 0

/** o texto dos objetos é medido na hora: a letra precisa ter chegado */
const waitForFont = () =>
  Promise.race([document.fonts?.load('550 15px Inter'), new Promise((resolve) => setTimeout(resolve, 1200))]).catch(
    () => undefined,
  )

async function renderSvg(original: string, { dark, accent, resolveImage, isForPaper = false }: DrawingOptions) {
  const source = resolveImage ? resolveImages(original, resolveImage) : original
  const key = `${dark}${accent}${isForPaper}|${source.replace(/^\s*%% layout .*$/m, '')}`
  const ready = cache.get(key)
  if (ready) return ready
  const mermaid = await loadMermaid()
  await waitForFont()
  mermaid.initialize(mermaidConfig(dark, accent))
  const id = `mm${++count}`
  const { svg } = await mermaid.render(id, await replaceBrokenImages(source))
  cache.set(key, svg)
  return svg
}

/**
 * Desenha o diagrama. O desenho só aparece quando a função devolvida é chamada,
 * assim quem pediu pode desistir se algo mudou enquanto o Mermaid trabalhava.
 */
export async function drawDiagram(box: HTMLElement, source: string, options: DrawingOptions): Promise<() => Drawing> {
  const html = await renderSvg(source, options)
  return () => {
    box.innerHTML = html
    const svg = box.querySelector('svg')
    const diagram = parseDiagram(source)
    return { svg, diagram, map: svg && finishDrawing(svg, diagram) }
  }
}
