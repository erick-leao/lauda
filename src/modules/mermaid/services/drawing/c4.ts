// O Mermaid desenha o C4 à parte dos outros tipos: aqui o desenho ganha a mesma forma deles, com a aparência do Lauda.
import { t } from '@/config/i18n'
import { clamp } from '@/utils/text'
import { headerOf, partsOf, type C4Level } from '../../domain/c4'
import { edgesOf, type Box } from '../../domain/operations'
import type { Diagram, DiagramGroup, EdgeItem, StyleItem } from '../../types/mermaid.types'
import { moveBy, svgElement, translate } from './geometry'
import type { Pair } from './routes'

/** o nome que o mapa do desenho procura no traço de cada ligação */
export const c4EdgeId = (index: number) => `c4-${index}`

const LEVEL_NAMES: Record<C4Level, string> = {
  Person: t('Pessoa'),
  System: t('Sistema'),
  Container: t('Contêiner'),
  Component: t('Componente'),
}

const BOUNDARY_NAMES: Record<string, string> = {
  Enterprise_Boundary: t('Empresa'),
  System_Boundary: LEVEL_NAMES.System,
  Container_Boundary: LEVEL_NAMES.Container,
}

const styleOf = (diagram: Diagram, id: string) =>
  diagram.items.findLast((item): item is StyleItem => item.type === 'style' && item.id === id)?.css ?? ''

const colorIn = (css: string, name: string) => css.match(new RegExp(`(?:^|,)${name}:((?:[^,(]|\\([^)]*\\))*)`))?.[1]

/** as cores escolhidas no código valem mais que as do Lauda; as de costume do Mermaid saem */
function paintNode(node: Element, css: string) {
  const fill = colorIn(css, 'fill')
  const stroke = colorIn(css, 'stroke')
  // sobre uma cor escolhida, a letra de costume do Mermaid é branca
  const ink = colorIn(css, 'color') ?? (fill && '#ffffff')
  const outline = [fill && `fill:${fill} !important`, stroke && `stroke:${stroke} !important`].filter(Boolean).join(';')
  for (const part of node.querySelectorAll('.label-container,.label-container *')) part.setAttribute('style', outline)
  const label = node.querySelector(':scope>.label')
  label?.setAttribute('style', ink ? `color:${ink} !important` : '')
  label?.classList.toggle('c4-painted', !!ink)
  for (const text of node.querySelectorAll('.label text')) text.removeAttribute('style')
}

/** [Container: Go] vira [Contêiner: Go] */
function translateLevel(node: Element, shape: string) {
  const words = [...node.querySelectorAll('.c4-type .text-inner-tspan')]
  const last = words.findIndex((word) => /[:\]]$/.test(word.textContent!))
  if (last < 0) return
  const sign = words[last].textContent!.at(-1)
  words.slice(1, last + 1).forEach((word) => (word.textContent = ''))
  words[0].textContent = '[' + LEVEL_NAMES[partsOf(shape).level] + sign
}

const HEAD = 24
/** quanto da cabeça aparece acima do corpo */
const NECK = 36

/** a cabeça do Mermaid é maior que o texto: fica menor, atrás do corpo, e a pessoa sobe para a altura dos vizinhos */
function drawPerson(node: Element) {
  const body = node.querySelector('.label-container>rect')
  const head = node.querySelector('.label-container>circle')
  if (!body || !head) return
  const top = +head.getAttribute('cy')! - +head.getAttribute('r')!
  const newTop = +body.getAttribute('y')! - NECK
  head.setAttribute('r', String(HEAD))
  head.setAttribute('cy', String(newTop + HEAD))
  body.before(head)
  for (const side of ['rx', 'ry']) body.setAttribute(side, '20')
  moveBy(node, 0, top - newTop)
}

function finishNodes(svg: SVGSVGElement, diagram: Diagram) {
  for (const [id, { shape }] of diagram.nodes) {
    // o Mermaid guarda ícones no mesmo desenho, com nomes que um objeto também pode ter, como "database"
    const node = svg.querySelector(`g.node#${CSS.escape(svg.id + '-' + id)}`)
    if (!node) continue
    paintNode(node, styleOf(diagram, id))
    translateLevel(node, shape)
    drawPerson(node)
  }
}

// ---- grupos

const text = (attributes: Record<string, string>, content: string) => {
  const element = svgElement('text', attributes)
  element.textContent = content
  return element
}

/** o nome, o tipo ao lado e a descrição embaixo; o grupo o centraliza */
function boundaryLabel({ title, shape = '', technology, description }: DiagramGroup) {
  const label = svgElement('g', { class: 'cluster-label' })
  const line = text({ y: '20' }, title)
  const type = technology || BOUNDARY_NAMES[shape]
  if (type) {
    const kind = svgElement('tspan', { class: 'c4-kind', dx: '7' })
    kind.textContent = `[${type}]`
    line.append(kind)
  }
  label.append(line)
  if (description) label.append(text({ y: '39', class: 'c4-kind' }, description))
  return label
}

/**
 * Os limites são desenhados sem nome e por cima dos objetos: passam para trás deles, de fora para dentro.
 * Ficam na frente das linhas, que não riscam os nomes.
 */
function finishBoundaries(svg: SVGSVGElement, diagram: Diagram) {
  // cada um é desenhado depois dos que estão dentro dele, como os fins de grupo no código
  const drawn = [...svg.querySelectorAll<SVGGElement>(':scope>g')].filter((group) => group.querySelector(':scope>rect'))
  const ids = diagram.items.flatMap((item) => (item.type === 'end' ? [item.id] : []))
  drawn.forEach((element, i) => {
    const group = diagram.groups.get(ids[i])
    if (!group) return
    const outline = element.querySelector('rect')!
    const css = styleOf(diagram, group.id)
    element.id = `${svg.id}-${group.id}`
    element.classList.add('cluster', 'c4-boundary')
    if (/Node/.test(group.shape ?? '')) element.classList.add('c4-machine')
    for (const name of ['fill', 'stroke', 'stroke-width', 'stroke-dasharray']) outline.removeAttribute(name)
    const colors = ['fill', 'stroke'].map((name) => colorIn(css, name) && `${name}:${colorIn(css, name)} !important`)
    outline.setAttribute('style', colors.filter(Boolean).join(';'))
    const label = boundaryLabel(group)
    const ink = colorIn(css, 'color')
    if (ink) label.setAttribute('style', `--ink:${ink};--sub:${ink}`)
    element.querySelectorAll(':scope>text').forEach((line) => line.remove())
    element.append(label)
  })
  let next = svg.querySelector('g.node')?.closest('svg>g') ?? null
  for (const element of drawn) {
    svg.insertBefore(element, next)
    next = element
  }
}

// ---- ligações

const isDrawn = ({ from, to }: EdgeItem, { nodes, groups }: Diagram) =>
  [from, to].every((id) => nodes.has(id) || groups.has(id))

/** repetidas na mesma direção são um traço só, com o texto da última */
function drawnEdges(diagram: Diagram) {
  const last = new Map<string, number>()
  edgesOf(diagram).forEach((edge, i) => {
    if (isDrawn(edge, diagram)) last.set(JSON.stringify([edge.from, edge.to]), i)
  })
  return [...last.values()]
}

/** o texto da ligação, na origem: quem traça o caminho o põe no lugar */
function edgeLabel(edge: EdgeItem, index: number, order: string) {
  const { label, technology, style } = edge
  const group = svgElement('g', { class: 'edgeLabel c4-label' })
  const inner = svgElement('g', { class: 'label', 'data-id': c4EdgeId(index) })
  inner.append(svgElement('rect'))
  if (label) inner.append(text({ class: 'c4-verb' }, order + label))
  if (technology) inner.append(text({ class: 'c4-kind' }, `[${technology}]`))
  const color = style?.textColor
  if (color) inner.querySelectorAll('text').forEach((line) => (line.style.cssText = `fill:${color} !important`))
  group.append(inner)
  return group
}

function finishEdges(svg: SVGSVGElement, diagram: Diagram) {
  const lines = [...svg.querySelectorAll<SVGElement>(':scope>g>:is(line,path)')]
  const layer = lines[0]?.parentElement
  if (!layer) return
  const edges = edgesOf(diagram)
  // no diagrama dinâmico, o Mermaid numera as ligações
  const isNumbered = headerOf(diagram) === 'C4Dynamic'
  const parts = drawnEdges(diagram).flatMap((index, i) => {
    const line = lines[i]
    if (!line) return []
    const path = svgElement('path', { class: 'c4-line', d: 'M0 0', 'data-edge': 'true', 'data-id': c4EdgeId(index) })
    for (const name of ['marker-start', 'marker-end'])
      if (line.hasAttribute(name)) path.setAttribute(name, line.getAttribute(name)!)
    const edge = edges[index]
    const color = edge.style?.lineColor
    if (color) path.style.cssText = `stroke:${color} !important`
    return edge.label || edge.technology ? [path, edgeLabel(edge, index, isNumbered ? `${i + 1}: ` : '')] : [path]
  })
  // os traços passam por trás dos objetos, e os textos ficam por cima de tudo
  const behind = svgElement('g')
  behind.append(...parts.filter((part) => part.nodeName === 'path'))
  svg.insertBefore(behind, svg.querySelector('g.node')!.closest('svg>g'))
  layer.replaceChildren(...parts.filter((part) => part.nodeName === 'g'))
}

const LINE_HEIGHT = 16

/** quebra o texto da ligação no espaço que há entre os objetos e põe o fundo atrás dele */
function wrapLabel(label: SVGGElement, room: number) {
  const lines: SVGTextElement[] = []
  for (const line of label.querySelectorAll('text')) {
    const words = line.textContent!.split(/\s+/)
    let current = line
    current.textContent = ''
    for (const word of words) {
      const before = current.textContent!
      current.textContent = before ? before + ' ' + word : word
      if (!before || current.getComputedTextLength() <= room) continue
      current.textContent = before
      const next = line.cloneNode() as SVGTextElement
      next.textContent = word
      current.after(next)
      lines.push(current)
      current = next
    }
    lines.push(current)
  }
  const width = Math.max(...lines.map((line) => line.getComputedTextLength())) + 12
  const height = lines.length * LINE_HEIGHT + 4
  lines.forEach((line, i) => {
    line.setAttribute('x', '0')
    line.setAttribute('y', String(-height / 2 + 2 + (i + 0.75) * LINE_HEIGHT))
  })
  const background = { x: -width / 2, y: -height / 2, width, height }
  for (const [key, value] of Object.entries(background)) label.querySelector('rect')!.setAttribute(key, String(value))
}

const USUAL_ROOM = 170
const LEAST_ROOM = 64

/** põe o texto no ponto dado; room é a largura que há para ele */
export function placeC4Label(label: SVGGElement, [x, y]: Pair, room = USUAL_ROOM) {
  wrapLabel(label, clamp(room, LEAST_ROOM, USUAL_ROOM))
  label.setAttribute('transform', translate(x, y))
}

/**
 * Leva o texto para o ponto da linha mais perto do meio em que ele não cobre nenhum objeto.
 * $offsetX e $offsetY foram medidos em outro traço: puxam o texto, mas ele não sai de cima da linha.
 */
export function slideC4Label(
  label: SVGGElement,
  path: SVGPathElement,
  { style }: EdgeItem,
  middle: Pair,
  nodes: Box[],
) {
  const { width, height } = label.getBBox()
  const target: Pair = [middle[0] + (Number(style?.offsetX) || 0), middle[1] + (Number(style?.offsetY) || 0)]
  const isFree = ([x, y]: Pair) =>
    nodes.every(
      (box) => Math.abs(box.x - x) >= (box.width + width) / 2 || Math.abs(box.y - y) >= (box.height + height) / 2,
    )
  const length = path.getTotalLength()
  const along = Array.from({ length: 21 }, (_, i): Pair => {
    const { x, y } = path.getPointAtLength(length * (0.1 + i * 0.04))
    return [x, y]
  })
  const free = along.filter(isFree)
  const distance = ([x, y]: Pair) => Math.hypot(x - target[0], y - target[1])
  const candidates = free.length ? free : along
  const isAtMiddle = target[0] === middle[0] && target[1] === middle[1] && (!free.length || isFree(middle))
  const [x, y] = isAtMiddle
    ? middle
    : candidates.reduce((best, point) => (distance(point) < distance(best) ? point : best))
  label.setAttribute('transform', translate(x, y))
}

/** afasta, para cima e para baixo, os textos que ficariam um em cima do outro */
export function separateC4Labels(labels: SVGGElement[]) {
  const boxes = labels.map((label) => {
    const { e: x, f: y } = label.transform.baseVal.consolidate()!.matrix
    const { width, height } = label.getBBox()
    return { label, x, y, width, height }
  })
  for (let round = 0; round < 6; round++) {
    let isSettled = true
    for (const [i, a] of boxes.entries())
      for (const b of boxes.slice(i + 1)) {
        const overlap = (a.height + b.height) / 2 + 2 - Math.abs(a.y - b.y)
        if (Math.abs(a.x - b.x) >= (a.width + b.width) / 2 || overlap <= 0) continue
        const down = a.y > b.y ? 1 : -1
        a.y += (down * overlap) / 2
        b.y -= (down * overlap) / 2
        isSettled = false
      }
    if (isSettled) break
  }
  for (const { label, x, y } of boxes) label.setAttribute('transform', translate(x, y))
}

/** uma ligação do objeto com ele mesmo sai e volta pelo lado direito */
export function c4Loop({ x, y, width, height }: Box): { path: string; side: Pair } {
  const right = x + width / 2
  const spread = Math.min(18, height / 4)
  return {
    path: `M${right} ${y - spread}C${right + 44} ${y - spread - 16} ${right + 44} ${y + spread + 16} ${right} ${y + spread}`,
    side: [right + 36, y],
  }
}

// ---- título

/** o título do diagrama, no meio e acima de tudo */
export function placeC4Title(svg: SVGSVGElement) {
  const title = svg.querySelector<SVGTextElement>(':scope>.c4-title')
  if (!title) return
  const { x, y, width, height } = svg.viewBox.baseVal
  const needed = Math.max(width, title.getComputedTextLength() + 32)
  title.setAttribute('x', String(x + width / 2))
  title.setAttribute('y', String(y - 6))
  svg.setAttribute('viewBox', [x - (needed - width) / 2, y - 34, needed, height + 34].join(' '))
  svg.style.maxWidth = needed + 'px'
}

/** prepara o desenho para os passos que valem para todos os tipos */
export function prepareC4(svg: SVGSVGElement, diagram: Diagram) {
  svg.querySelector(':scope>text')?.setAttribute('class', 'c4-title')
  finishNodes(svg, diagram)
  finishEdges(svg, diagram)
  finishBoundaries(svg, diagram)
}
