// Liga e desliga destaque, sublinhado, sobrescrito, subscrito e tecla no que está selecionado.
import { t } from '@/config/i18n'
import { isMac } from '@/config/platform'
import { elementOf } from '@/utils/dom'
import type { InlineTag } from '../types/editor.types'
import { TEXT_BLOCKS } from './blocks'
import { getCaret, select, selectContents } from './selection'

export const INLINE_TAGS: InlineTag[] = ['mark', 'u', 'sup', 'sub', 'kbd']

/** como cada marca pode aparecer no documento; o número de uma nota não é um sobrescrito */
export const SELECTOR_OF: Record<InlineTag, string> = {
  mark: 'mark',
  u: 'u,ins',
  sup: 'sup:not(.fnr)',
  sub: 'sub',
  kbd: 'kbd',
}

/** o que entra quando não há nada selecionado */
const SAMPLES: Record<InlineTag, string> = {
  mark: t('texto'),
  u: t('texto'),
  sup: '2',
  sub: '2',
  kbd: isMac ? '⌘' : 'Ctrl',
}

function unwrap(element: Element, isCollapsed: boolean) {
  const { firstChild, lastChild } = element
  element.replaceWith(...element.childNodes)
  if (!firstChild) return
  const range = document.createRange()
  range.setStartBefore(firstChild)
  range.setEndAfter(lastChild!)
  if (isCollapsed) range.collapse(false)
  select(range)
}

/** os textos selecionados, juntos por bloco: a marca não pode atravessar dois parágrafos */
function selectedTexts(visual: HTMLElement, range: Range) {
  const byBlock = new Map<Element | null, Text[]>()
  const walker = document.createTreeWalker(visual, NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) {
    const text = walker.currentNode as Text
    if (!range.intersectsNode(text) || !text.nodeValue!.trim()) continue
    const parent = elementOf(text)
    if (parent.closest('pre,.cm,[contenteditable=false]')) continue
    const block = parent.closest(TEXT_BLOCKS)
    byBlock.set(block, [...(byBlock.get(block) || []), text])
  }
  return [...byBlock.values()]
}

const isLeftover = (node: Node | null): node is Element =>
  node instanceof Element && !node.textContent && !node.matches('br,input,img')

function wrap(texts: Text[], tag: InlineTag, selected: Range) {
  const first = texts[0]
  const last = texts[texts.length - 1]
  const range = document.createRange()
  range.setStart(first, first === selected.startContainer ? selected.startOffset : 0)
  range.setEnd(last, last === selected.endContainer ? selected.endOffset : last.length)
  if (range.collapsed) return null
  const element = document.createElement(tag)
  element.append(range.extractContents())
  element.querySelectorAll(SELECTOR_OF[tag]).forEach((inner) => inner.replaceWith(...inner.childNodes))
  range.insertNode(element)
  for (const sibling of [element.previousSibling, element.nextSibling]) if (isLeftover(sibling)) sibling.remove()
  return element
}

export function toggleInlineTag(visual: HTMLElement, tag: InlineTag) {
  const range = getCaret().getRangeAt(0)
  const current = elementOf(range.startContainer).closest(SELECTOR_OF[tag])
  if (current && visual.contains(current)) {
    unwrap(current, range.collapsed)
    return
  }
  if (range.collapsed) {
    const element = document.createElement(tag)
    element.textContent = SAMPLES[tag]
    range.insertNode(element)
    selectContents(element)
    return
  }
  const made = selectedTexts(visual, range)
    .map((texts) => wrap(texts, tag, range))
    .filter((element) => element !== null)
  if (!made.length) return
  const last = made[made.length - 1]
  const all = document.createRange()
  all.setStart(made[0], 0)
  all.setEnd(last, last.childNodes.length)
  select(all)
}
