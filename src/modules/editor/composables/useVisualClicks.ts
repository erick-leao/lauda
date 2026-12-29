import { useFollowLink } from '@/modules/workspace'
import { replaceWithParagraph } from '../services/blocks'
import { linkOf } from '../services/decorations'
import { useEditorStore } from '../stores/editor.store'
import type { EditorSurface } from './useEditorSurface'
import type { Footnotes } from './useFootnotes'
import type { FormulaPanel } from './useFormulaPanel'
import type { VisualDocument } from './useVisualDocument'

/** a largura da seta de uma seção recolhível: fora dela, o clique é para escrever no título */
const FOLD_ARROW = 34

interface Parts {
  content: VisualDocument
  footnotes: Footnotes
  formulas: FormulaPanel
}

/** o clique no texto: links, tarefas, notas, fórmulas, diagramas, seções e os botões das figuras */
export function useVisualClicks({ visual }: EditorSurface, { content, footnotes, formulas }: Parts) {
  const editor = useEditorStore()
  const follow = useFollowLink()

  function remove(figure: HTMLElement) {
    // o foco vem antes, para o cursor ficar no parágrafo que nasce no lugar
    visual.value!.focus({ preventScroll: true })
    replaceWithParagraph(figure)
    content.decorate()
    content.readBack({ isStep: true })
  }

  function openDiagram(figure: Element) {
    editor.openDiagram([...visual.value!.querySelectorAll('.mm')].indexOf(figure))
  }

  return function onClick(e: MouseEvent) {
    const target = e.target as HTMLElement
    const find = (selector: string) => target.closest<HTMLElement>(selector)

    if ((target as HTMLInputElement).type === 'checkbox') {
      // o navegador só marca a caixa depois deste evento
      setTimeout(() => content.readBack({ isStep: true }))
      return
    }

    const button = find('[data-a]')
    const figure = button?.closest('figure')
    if (figure && button!.dataset.a === 'del') return remove(figure)
    if (figure && button!.dataset.a === 'fx') return formulas.open(figure)
    if (button?.dataset.a === 'fnb') return footnotes.follow(button.closest('p')!.dataset.f!, 'reference')

    const formula = find('.fx')
    if (formula) return formulas.open(formula)
    const reference = find('.fnr')
    if (reference) return footnotes.follow(reference.dataset.f!, 'note')

    const title = find('summary')
    if (title) {
      e.preventDefault()
      const fold = title.parentElement as HTMLDetailsElement
      const isOnArrow = e.clientX < title.getBoundingClientRect().left + FOLD_ARROW
      if (e.detail && isOnArrow) fold.open = !fold.open
      return
    }

    const diagram = find('.mm')
    if (diagram) return openDiagram(diagram)

    const anchor = target.closest('a')
    if (anchor) {
      e.preventDefault()
      follow(linkOf(anchor))
    }
  }
}
