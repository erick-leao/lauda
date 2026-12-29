// O que se faz direto no campo do modo Código.
import { hasModifier } from '@/config/platform'
import { LINK, type DocumentLink } from '@/modules/markdown'
import { useFollowLink } from '@/modules/workspace'
import { formatSource } from '../services/source-format'
import { useEditorStore } from '../stores/editor.store'
import type { EditorSurface } from './useEditorSurface'
import type { Formatting } from './useFormatting'
import type { InsertionPoint } from './useInsertionPoint'
import type { Undo } from './useUndo'

/** o link que está embaixo do cursor */
function linkAt({ value, selectionStart }: HTMLTextAreaElement): DocumentLink | null {
  const start = value.lastIndexOf('\n', selectionStart - 1) + 1
  const end = value.indexOf('\n', selectionStart)
  const column = selectionStart - start
  for (const match of value.slice(start, end < 0 ? value.length : end).matchAll(LINK)) {
    const [whole, wikiImage, wiki, image, url] = match
    const isUnderCaret = column >= match.index && column <= match.index + whole.length
    if (isUnderCaret && !wikiImage && !image) return wiki ? { wiki } : { url }
  }
  return null
}

interface Parts {
  insertion: InsertionPoint
  formatting: Formatting
  undo: Undo
}

export function useSourceEvents({ source }: EditorSurface, { insertion, formatting, undo }: Parts) {
  const editor = useEditorStore()
  const follow = useFollowLink()

  function onInput() {
    insertion.setPane('source')
    editor.save(source.value!.value)
  }

  function onKeyDown(e: KeyboardEvent) {
    if (!hasModifier(e)) return
    const key = e.key.toLowerCase()
    if (key === 'z' || key === 'y') undo(key === 'z' && !e.shiftKey ? 'undo' : 'redo')
    else if (key === 'b' || key === 'i') {
      formatSource(source.value!, key === 'b' ? 'bold' : 'italic')
      formatting.saveSource()
    } else return
    e.preventDefault()
  }

  /** com Ctrl ou ⌘, o clique segue o link */
  function onClick(e: MouseEvent) {
    const link = hasModifier(e) && linkAt(source.value!)
    if (link) follow(link)
  }

  return { onInput, onKeyDown, onClick }
}
