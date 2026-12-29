import { placeCaret, placeCaretAtEnd, getCaret, select } from '../services/selection'
import { addFootnote, footnoteTarget, numberFootnotes } from '../services/footnotes'
import type { FormatTracker } from './useActiveFormats'
import type { EditorSurface } from './useEditorSurface'
import type { VisualDocument } from './useVisualDocument'

/** pisca o lugar aonde a pessoa chegou */
function flash(element: HTMLElement) {
  element.classList.remove('fl1')
  void element.offsetWidth
  element.classList.add('fl1')
}

export type Footnotes = ReturnType<typeof useFootnotes>

export function useFootnotes({ visual }: EditorSurface, { sync }: FormatTracker, content: VisualDocument) {
  function insert() {
    const element = visual.value!
    const note = addFootnote(element, getCaret().getRangeAt(0))
    content.decorate()
    numberFootnotes(element, { sort: true })
    content.readBack({ isStep: true })
    placeCaret(note)
    note.scrollIntoView({ block: 'center' })
    sync()
  }

  function goToNote(note: HTMLElement) {
    const back = note.querySelector('.fnb')
    if (!back) {
      placeCaretAtEnd(note)
      return
    }
    const range = document.createRange()
    range.selectNodeContents(note)
    range.setEndBefore(back)
    range.collapse(false)
    select(range)
  }

  function goToReference(reference: HTMLElement) {
    let next = reference.nextSibling
    if (next?.nodeType !== Node.TEXT_NODE) {
      next = document.createTextNode('')
      reference.after(next)
    }
    placeCaret(next!)
  }

  /** do número para a nota, e da nota de volta ao número */
  function follow(id: string, to: 'note' | 'reference') {
    const target = footnoteTarget(visual.value!, id, to)
    if (!target) return
    visual.value!.focus({ preventScroll: true })
    if (to === 'note') goToNote(target)
    else goToReference(target)
    target.scrollIntoView({ block: 'center' })
    flash(target)
  }

  return { insert, follow }
}
