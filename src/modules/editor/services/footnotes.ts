import { t } from '@/config/i18n'
import { footnoteRef } from '@/modules/markdown'
import { elementFrom, emptyParagraph } from '@/utils/dom'
import { notesOf } from './blocks'

const noteWith = (visual: HTMLElement, id: string) =>
  [...(notesOf(visual)?.children ?? [])].find((note) => (note as HTMLElement).dataset.f === id) as
    HTMLElement | undefined

function backButton() {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'fnb'
  button.contentEditable = 'false'
  button.dataset.a = 'fnb'
  button.setAttribute('aria-label', t('Voltar ao texto'))
  button.title = t('Voltar ao texto')
  button.textContent = '↩'
  return button
}

/** numera as notas na ordem em que aparecem no texto */
export function numberFootnotes(visual: HTMLElement, { sort = false } = {}) {
  const numbers = new Map<string, number>()
  visual.querySelectorAll<HTMLElement>('.fnr').forEach((reference) => {
    const id = reference.dataset.f!
    if (!numbers.has(id)) numbers.set(id, numbers.size + 1)
    reference.textContent = String(numbers.get(id))
    const note = noteWith(visual, id)
    reference.title = note ? note.textContent!.replace(/↩$/, '').trim() : t('Nota sem texto')
  })

  const section = notesOf(visual)
  if (!section) return
  const notes = [...section.children] as HTMLElement[]
  for (const note of notes) {
    note.dataset.n = String(numbers.get(note.dataset.f!) ?? '–')
    if (!note.querySelector('.fnb')) note.append(backButton())
  }
  if (!sort) return
  const numberOf = (note: HTMLElement) => Number(note.dataset.n) || Infinity
  notes.sort((a, b) => (numberOf(a) === numberOf(b) ? 0 : numberOf(a) - numberOf(b)))
  section.append(...notes)
}

/** põe a referência no lugar indicado e devolve a nota vazia, no fim do documento */
export function addFootnote(visual: HTMLElement, at: Range) {
  const used = new Set([...visual.querySelectorAll<HTMLElement>('[data-f]')].map((element) => element.dataset.f))
  let number = 1
  while (used.has(String(number))) number++
  at.collapse(false)
  at.insertNode(elementFrom(footnoteRef(String(number))))

  let section = notesOf(visual)
  if (!section) {
    section = document.createElement('section')
    section.className = 'fns'
    visual.append(section)
  }
  const note = emptyParagraph()
  note.dataset.f = String(number)
  section.append(note)
  return note
}

/** a nota de uma referência, ou a primeira referência de uma nota */
export const footnoteTarget = (visual: HTMLElement, id: string, to: 'note' | 'reference') =>
  to === 'note' ? noteWith(visual, id) : visual.querySelector<HTMLElement>(`.fnr[data-f="${CSS.escape(id)}"]`)
