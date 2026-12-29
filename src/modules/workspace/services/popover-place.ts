import { clamp } from '@/utils/text'

/** o que o painel acompanha, dentro da janela do app: um botão ou o ponto do clique */
export interface Anchor {
  left: number
  top: number
  bottom: number
}

const MARGIN = 8
const GAP = 6

export function anchorOf(element: Element): Anchor {
  const page = element.closest('.app')!.getBoundingClientRect()
  const { left, top, bottom } = element.getBoundingClientRect()
  return { left: left - page.left - MARGIN, top: top - page.top, bottom: bottom - page.top }
}

/** embaixo do que o painel acompanha, ou em cima se não couber; e sempre inteiro na janela */
export function placeBeside(anchor: Anchor, width: number, height: number) {
  const page = document.querySelector('.app')!.getBoundingClientRect()
  const below = anchor.bottom + GAP
  const above = anchor.top - GAP - height
  const y = below + height <= page.height ? below : above >= MARGIN ? above : page.height - height - MARGIN
  return { x: clamp(anchor.left, MARGIN, page.width - width - MARGIN), y: Math.max(MARGIN, y) }
}
