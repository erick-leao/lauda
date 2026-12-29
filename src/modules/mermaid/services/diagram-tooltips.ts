// A dica e o link dos objetos durante a leitura.
import { clamp } from '@/utils/text'

const SAFE_URL = /^(https?:|mailto:|[^:]*$)/i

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

export function attachTooltips(box: HTMLElement, open: (url: string) => void) {
  const isAttached = openers.has(box)
  openers.set(box, open)
  if (isAttached) return

  let tooltip: HTMLElement | null = null
  let shown: Element | null = null
  const hide = () => {
    tooltip?.remove()
    tooltip = shown = null
  }

  box.addEventListener('pointermove', (e) => {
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
  })
  box.addEventListener('pointerleave', hide)
  box.addEventListener(
    'click',
    (e) => {
      const element = e.target as Element
      const target = element.closest<SVGGElement>('.tipd[data-url]')
      if (element.closest('a')) e.preventDefault()
      if (!target || !SAFE_URL.test(target.dataset.url!)) return
      e.stopPropagation()
      hide()
      openers.get(box)!(target.dataset.url!)
    },
    true,
  )
}
