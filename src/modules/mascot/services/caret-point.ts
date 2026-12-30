// Onde está o cursor do texto na janela, para o Laudinho olhar o que está sendo escrito.
import { elementOf } from '@/utils/dom'
import type { Point } from '../types/mascot.types'

/** a largura de uma letra no modo Código */
const LETTER = 8.4

function inSource(field: HTMLTextAreaElement): Point | null {
  const before = field.value.slice(0, field.selectionStart)
  const line = before.split('\n').length - 1
  const row = field.previousElementSibling?.children[line]?.getBoundingClientRect()
  if (!row) return null
  const column = before.length - before.lastIndexOf('\n') - 1
  return [row.left + Math.min(row.width, column * LETTER), row.top + 12]
}

export function caretPoint(): Point | null {
  const field = document.activeElement
  if (field instanceof HTMLTextAreaElement) return inSource(field)
  const selection = getSelection()
  if (!selection?.rangeCount) return null
  const range = selection.getRangeAt(0)
  // num parágrafo vazio o cursor não tem medida: vale a do parágrafo
  const rect = range.getClientRects()[0] ?? elementOf(range.startContainer).getBoundingClientRect()
  return [rect.left, rect.top + 10]
}
