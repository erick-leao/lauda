import { isVsCode } from '@/config/platform'
import { markdownToHtml } from '@/modules/markdown'
import { isIn } from '../services/blocks'
import { getCaret } from '../services/selection'
import type { FormatTracker } from './useActiveFormats'
import type { Images } from './useImages'
import type { InsertionPoint } from './useInsertionPoint'
import type { VisualDocument } from './useVisualDocument'

interface Parts {
  insertion: InsertionPoint
  tracker: FormatTracker
  content: VisualDocument
  images: Images
}

/** no VS Code o colar chega de dentro de um execCommand dele, e o Chromium ignora outro enquanto o primeiro não acaba */
const whenAllowed = (insert: () => void) => (isVsCode ? setTimeout(insert) : insert())

export function usePasteAndDrop({ insertion, tracker, content, images }: Parts) {
  const insert = (command: 'insertText' | 'insertHTML', value: string) => document.execCommand(command, false, value)

  /** o que se cola é lido como Markdown; numa célula ou legenda, entra como texto numa linha só */
  function pasteText(text: string) {
    const block = tracker.block()
    const isOneLine = !/\n/.test(text.trim())
    if (isOneLine || isIn(block, 'td,th,figcaption,pre'))
      insert('insertText', isIn(block, 'pre') ? text : text.replace(/\n/g, ' '))
    else {
      insert('insertHTML', markdownToHtml(text))
      content.decorate()
    }
    content.readBack({ isStep: true })
  }

  function onPaste(e: ClipboardEvent) {
    const { files } = e.clipboardData!
    if (images.hasImage(files)) {
      e.preventDefault()
      insertion.set(getCaret().getRangeAt(0).cloneRange())
      const pasted = [...files]
      whenAllowed(() => images.addFiles(pasted))
      return
    }
    const text = e.clipboardData!.getData('text/plain').replace(/\r\n?/g, '\n')
    if (!text) return
    e.preventDefault()
    whenAllowed(() => pasteText(text))
  }

  function onDragOver(e: DragEvent) {
    if (e.dataTransfer!.types.includes('Files')) e.preventDefault()
  }

  function onDrop(e: DragEvent) {
    const { files } = e.dataTransfer!
    if (!files.length) return
    e.preventDefault()
    insertion.set(document.caretRangeFromPoint?.(e.clientX, e.clientY) ?? null)
    images.addFiles(files)
  }

  return { onPaste, onDragOver, onDrop }
}
