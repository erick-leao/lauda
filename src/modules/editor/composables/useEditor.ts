// Monta o editor: cada composable cuida de uma parte e recebe as de que precisa.
import { inject, onMounted, provide, type InjectionKey } from 'vue'
import { useWindowEvent } from '@/composables/useWindowEvent'
import { useAppStore } from '@/stores/app.store'
import { holdComments } from '../services/hidden-comments'
import { useActiveFormats } from './useActiveFormats'
import { useCodeBlockTools } from './useCodeBlockTools'
import { useEditorSurface } from './useEditorSurface'
import { useEditorSync } from './useEditorSync'
import { useFootnotes } from './useFootnotes'
import { useFormatting } from './useFormatting'
import { useFormulaPanel } from './useFormulaPanel'
import { useImages } from './useImages'
import { useInsertionPoint } from './useInsertionPoint'
import { useInsertions } from './useInsertions'
import { useLinkField } from './useLinkField'
import { usePasteAndDrop } from './usePasteAndDrop'
import { useScrollSync } from './useScrollSync'
import { useSourceEvents } from './useSourceEvents'
import { useTableTools } from './useTableTools'
import { useToolbar } from './useToolbar'
import { useUndo } from './useUndo'
import { useVisualClicks } from './useVisualClicks'
import { useVisualDocument, type VisualDocument } from './useVisualDocument'
import { useVisualKeyboard } from './useVisualKeyboard'

function createEditor() {
  const app = useAppStore()
  const surface = useEditorSurface()
  const insertion = useInsertionPoint(surface)
  const tracker = useActiveFormats(surface, insertion)

  // as ferramentas da tabela e o documento precisam um do outro
  const tables = useTableTools(surface, { insertion, tracker, content: () => content })
  const content: VisualDocument = useVisualDocument(surface, {
    onReplace: tables.hide,
    onResize: tables.place,
  })

  const undo = useUndo(surface, insertion)
  const formatting = useFormatting(surface, insertion, tracker, content)
  const footnotes = useFootnotes(surface, tracker, content)
  const formulas = useFormulaPanel(surface, content, { onOpen: tables.hide })
  const insertions = useInsertions(surface, { insertion, tracker, content, formatting, footnotes, formulas })
  const codeBlocks = useCodeBlockTools(surface, () => content)
  const images = useImages(insertions)
  const links = useLinkField(formatting)
  const toolbar = useToolbar(surface, { insertion, formatting, links })
  const scroll = useScrollSync(surface)

  let putCommentsBack = () => {}
  const visualEvents = {
    onKeyDown: useVisualKeyboard(surface, {
      tracker,
      content,
      formatting,
      insertions,
      footnotes,
      tables,
      codeBlocks,
      undo,
    }),
    onClick: useVisualClicks(surface, { content, footnotes, formulas }),
    ...usePasteAndDrop({ insertion, tracker, content, images }),
    onBeforeInput() {
      putCommentsBack = holdComments(surface.visual.value!, { isDeletion: true })
    },
    onInput() {
      putCommentsBack()
      insertion.setPane('visual')
      tables.hide()
      content.readBack()
    },
    /** o cursor andou */
    onCaretMove(e: Event) {
      if (!(e.target as Element).closest('textarea,button,.mm')) tracker.sync()
    },
    onMouseMove(e: MouseEvent) {
      codeBlocks.onMouseMove(e)
      tables.onMouseMove(e)
    },
    onMouseLeave() {
      codeBlocks.hide()
      tables.hide()
    },
  }
  const sourceEvents = useSourceEvents(surface, { insertion, formatting, undo })

  useEditorSync(surface, { insertion, tracker, content, scroll, hideTools: tables.hide })

  // um clique fora fecha o que estava aberto; antes de todos, porque depois os painéis já se foram
  useWindowEvent(
    'mousedown',
    (e) => {
      const target = e.target as Element
      if (tables.openBar.value && !target.closest('.tc')) tables.hide()
      if (tables.preview.value && app.popover && !target.closest('.pop')) tables.endPreview()
      if (links.isOpen.value && !target.closest('.pop,[role=toolbar]')) links.close()
    },
    { capture: true },
  )
  useWindowEvent('resize', tables.hide)

  // Enter cria parágrafos, e não divs
  onMounted(() => document.execCommand('defaultParagraphSeparator', false, 'p'))

  return {
    surface,
    insertion,
    tracker,
    tables,
    formulas,
    insertions,
    codeBlocks,
    images,
    links,
    toolbar,
    scroll,
    visualEvents,
    sourceEvents,
  }
}

export type Editor = ReturnType<typeof createEditor>

const EDITOR: InjectionKey<Editor> = Symbol('editor')

/** o editor, para a tela que o contém; as partes dela o recebem com useEditorParts */
export function useEditor() {
  const editor = createEditor()
  provide(EDITOR, editor)
  return editor
}

export function useEditorParts() {
  const editor = inject(EDITOR)
  if (!editor) throw new Error('fora do editor')
  return editor
}
