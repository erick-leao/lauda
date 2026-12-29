/** ninguém mais trata este evento */
export function swallow(e: Event) {
  e.preventDefault()
  e.stopPropagation()
  e.stopImmediatePropagation()
}

export function emptyParagraph() {
  const p = document.createElement('p')
  p.innerHTML = '<br>'
  return p
}

export const elementOf = (node: Node): Element => (node.nodeType === 3 ? node.parentElement! : (node as Element))

export function elementFrom<T extends Element = HTMLElement>(html: string): T {
  const box = document.createElement('div')
  box.innerHTML = html
  return box.firstElementChild as unknown as T
}
