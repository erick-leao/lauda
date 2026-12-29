import { isGroupBox, outlineOf, screenToLocal, svgElement } from './geometry'

/** o sinal de que o objeto abre um link */
export function addLinkBadge(element: SVGGElement) {
  const outline = isGroupBox(element) ? element.querySelector('rect')! : outlineOf(element)
  const rect = outline.getBoundingClientRect()
  const corner = new DOMPoint(rect.right, rect.top).matrixTransform(screenToLocal(element))
  element.append(
    svgElement('path', {
      class: 'gobadge',
      transform: `translate(${corner.x - 5},${corner.y + 5})`,
      d: 'M8.500 0a8.500 8.500 0 1 1-17 0a8.500 8.500 0 1 1 17 0zM-2.800 2.800L2.800-2.800M-1.600-2.800H2.800V1.600',
    }),
  )
}
