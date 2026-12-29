// A dica e o link dos objetos de um desenho que não está sendo editado.
import { clamp } from '@/utils/text'
import { isSafeUrl } from '@/utils/url'

/** quem abre os links de cada desenho; é também a marca de que ele já tem as dicas */
const openers = new WeakMap<HTMLElement, (url: string) => void>()

const readable = (url: string) => {
  try {
    return decodeURI(url)
  } catch {
    return url
  }
}

function fillTooltip(tooltip: HTMLElement, { tip, url }: DOMStringMap) {
  tooltip.replaceChildren()
  const add = (text: string, className = '') => {
    const line = document.createElement('div')
    line.className = className
    line.textContent = text
    tooltip.append(line)
  }
  if (tip) add(tip)
  if (url) add(readable(url).replace(/^https?:\/\//, ''), 'u')
}

function placeTooltip(tooltip: HTMLElement, target: Element) {
  const rect = target.getBoundingClientRect()
  const parent = tooltip.offsetParent?.getBoundingClientRect() ?? { left: 0, top: 0, width: innerWidth }
  const { offsetWidth: width, offsetHeight: height } = tooltip
  const x = rect.left + rect.width / 2 - parent.left - width / 2
  const y = rect.top - parent.top - height - 10
  tooltip.style.left = clamp(x, 8, parent.width - width - 8) + 'px'
  tooltip.style.top = (y < 8 ? rect.bottom - parent.top + 10 : y) + 'px'
}

/** o link do objeto que está neste ponto do desenho */
export function linkAt(element: Element) {
  const url = element.closest<SVGGElement>('.tipd[data-url]')?.dataset.url
  return url && isSafeUrl(url) ? url : undefined
}

/** mostra a dica do objeto que está debaixo do mouse; devolve a função que deixa de mostrar */
export function attachTooltips(box: HTMLElement) {
  let tooltip: HTMLElement | null = null
  let shown: Element | null = null
  const hide = () => {
    tooltip?.remove()
    tooltip = shown = null
  }

  function show(e: PointerEvent) {
    const target = (e.target as Element).closest<SVGGElement>('.tipd')
    if (!target || (!target.dataset.tip && !target.dataset.url)) {
      hide()
      return
    }
    if (!tooltip) {
      tooltip = document.createElement('div')
      tooltip.className = 'dgtip'
      tooltip.setAttribute('role', 'tooltip')
      ;(box.closest('.app') || document.body).append(tooltip)
    }
    if (shown !== target) {
      shown = target
      fillTooltip(tooltip, target.dataset)
    }
    placeTooltip(tooltip, target)
  }

  const listeners = new AbortController()
  const options = { signal: listeners.signal, passive: true }
  box.addEventListener('pointermove', show, options)
  // ao clicar, arrastar ou aproximar, o objeto sai de perto dela
  for (const type of ['pointerdown', 'pointerleave', 'wheel']) box.addEventListener(type, hide, options)
  return () => {
    listeners.abort()
    hide()
  }
}

/** no documento: a dica, e o clique em um objeto com link, que o abre em vez de expandir o desenho */
export function attachReading(box: HTMLElement, open: (url: string) => void) {
  const isAttached = openers.has(box)
  openers.set(box, open)
  if (isAttached) return

  attachTooltips(box)
  box.addEventListener(
    'click',
    (e) => {
      const element = e.target as Element
      if (element.closest('a')) e.preventDefault()
      const url = linkAt(element)
      if (!url) return
      e.stopPropagation()
      openers.get(box)!(url)
    },
    true,
  )
}
