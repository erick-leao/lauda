// O documento no modo Visual: mostra o Markdown como texto pronto e traz de volta o que a pessoa mudou.
import { t } from '@/config/i18n'
import { ACCENT } from '@/config/theme'
import { htmlToMarkdown, markdownToHtml, mergeEdit } from '@/modules/markdown'
import { attachReading, drawDiagram, MermaidUnavailableError } from '@/modules/mermaid'
import { useDocumentsStore, useFollowLink, type Relocation } from '@/modules/workspace'
import { useAppStore } from '@/stores/app.store'
import { ensureParagraphs } from '../services/blocks'
import { keepCaret } from '../services/caret-offset'
import { decorateImages, decorateLead, decorateLinks, ensureCheckboxes } from '../services/decorations'
import { numberFootnotes } from '../services/footnotes'
import { renderFormula } from '../services/formula.service'
import { useEditorStore } from '../stores/editor.store'
import type { EditorSurface } from './useEditorSurface'

interface Shown {
  element: HTMLElement
  path: string
  /** o texto que está na tela, já com o que a pessoa mudou */
  content: string
  /** quantos documentos havia quando os links foram marcados: um a mais pode ser o destino de um deles */
  documentCount: number
  /** a última mudança de nomes: um link pode ter ganhado o destino que faltava */
  relocation: Relocation | null
  /** o texto como estava quando foi mostrado, e o mesmo texto depois de ir e voltar do HTML */
  original: string
  normalized: string | null
}

interface Hooks {
  /** o documento vai ser refeito: nada do que apontava para ele vale mais */
  onReplace: () => void
  /** algo mudou de altura depois de pronto, como uma imagem que chegou */
  onResize: () => void
}

export type VisualDocument = ReturnType<typeof useVisualDocument>

export function useVisualDocument({ visual }: EditorSurface, { onReplace, onResize }: Hooks) {
  const app = useAppStore()
  const documents = useDocumentsStore()
  const editor = useEditorStore()
  const follow = useFollowLink()

  let shown: Shown | null = null
  let drawnTheme = ''
  /** o que cada figura está mostrando: um desenho que chega atrasado não troca o mais novo */
  const drawing = new WeakMap<Element, string>()

  /** refaz o HTML, se o que está na tela não é o que está guardado */
  function render() {
    const element = visual.value
    const { path, content, relocation } = documents
    const documentCount = documents.documents.length
    if (!element) {
      shown = null
      return
    }
    const isSameDocument = shown?.element === element && shown.path === path
    if (!shown || !isSameDocument || shown.content !== content) {
      // o texto mudou por fora com a pessoa escrevendo nele: o cursor continua no mesmo lugar
      const putCaretBack = isSameDocument && document.activeElement === element ? keepCaret(element) : null
      element.innerHTML = markdownToHtml(content)
      shown = { element, path, content, documentCount, relocation, original: content, normalized: null }
      onReplace()
      decorate()
      putCaretBack?.()
      return
    }
    if (shown.documentCount !== documentCount || shown.relocation !== relocation) {
      Object.assign(shown, { documentCount, relocation })
      markLinks(element)
    }
    if (drawnTheme !== app.theme) drawDiagrams()
  }

  /** descarta o que está na tela: a mudança foi recusada */
  function discard() {
    shown = null
    render()
  }

  const markLinks = (element: HTMLElement) =>
    decorateLinks(element, (link) => !!documents.resolve(link) || documents.opensInVsCode(link))

  function decorate() {
    const element = visual.value
    if (!element) return
    ensureParagraphs(element)
    numberFootnotes(element)
    markLinks(element)
    decorateImages(element, documents.imageAddress, onResize)
    decorateLead(element)
    drawDiagrams()
    element.querySelectorAll<HTMLElement>('.fx').forEach(drawFormula)
  }

  function drawDiagrams() {
    drawnTheme = app.theme
    visual.value?.querySelectorAll<HTMLElement>('.mm').forEach(drawFigure)
  }

  async function drawFigure(figure: HTMLElement) {
    const box = figure.querySelector<HTMLElement>('.dg')!
    const source = figure.dataset.src!
    const key = app.theme + source
    drawing.set(figure, key)
    try {
      const show = await drawDiagram(box, source, {
        dark: app.theme === 'dark',
        accent: ACCENT,
        resolveImage: documents.imageAddress,
      })
      if (drawing.get(figure) !== key || !box.isConnected) return
      show()
      attachReading(box, (url) => follow({ url }))
      figure.classList.remove('bad')
      onResize()
    } catch (error) {
      if (drawing.get(figure) !== key) return
      figure.classList.add('bad')
      box.textContent =
        error instanceof MermaidUnavailableError
          ? t('Não foi possível carregar o desenho dos diagramas.')
          : t('Ainda não dá para desenhar este diagrama. Clique para corrigir o código.')
    }
  }

  async function drawFormula(formula: HTMLElement) {
    const source = formula.dataset.src!
    const isBlock = formula.nodeName === 'FIGURE'
    const box = isBlock ? formula.querySelector<HTMLElement>('.fo')! : formula
    drawing.set(formula, source)
    if (!source.trim()) {
      box.textContent = t('Nova fórmula')
      formula.classList.add('vz')
      return
    }
    try {
      const html = await renderFormula(source, isBlock)
      if (drawing.get(formula) !== source) return
      box.innerHTML = html
      formula.classList.remove('bad', 'vz')
      formula.title = isBlock ? '' : t('Clique para editar')
    } catch {
      if (drawing.get(formula) !== source) return
      box.textContent = source
      formula.classList.remove('vz')
      formula.classList.add('bad')
      formula.title = t('A fórmula ainda não está completa')
    }
  }

  /** guarda o que está na tela; do arquivo só muda o que a pessoa mudou */
  function readBack(options: { isStep?: boolean } = {}) {
    const element = visual.value
    // fora da página não há texto a guardar: salvar aqui apagaria o arquivo
    if (!element?.isConnected || !shown) return
    ensureCheckboxes(element)
    if (shown.normalized === null) {
      const copy = document.createElement('div')
      copy.innerHTML = markdownToHtml(shown.original)
      shown.normalized = htmlToMarkdown(copy)
    }
    const content = mergeEdit(shown.original, shown.normalized, htmlToMarkdown(element))
    shown.content = content
    editor.save(content, options)
  }

  return { render, discard, decorate, readBack, drawFormula }
}
