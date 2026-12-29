// A folha do PDF: o documento pronto para o papel, montado fora da tela. Só ela aparece na impressão (paper.css).
import { isBrowser } from '@/config/platform'
import { ACCENT, TEXT_SIZES } from '@/config/theme'
import { decorateImages, decorateLead, linkOf, numberFootnotes, renderFormula } from '@/modules/editor'
import { highlightCode, markdownToHtml } from '@/modules/markdown'
import { drawDiagram } from '@/modules/mermaid'
import type { ReadingLook } from '@/types/reading.types'
import { slug } from '@/utils/text'
import { decodeUrl, isExternal } from '@/utils/url'
import type { Paper } from '../types/pdf.types'
import { pageHeightOf, PAPER_TEXT_SCALE } from '../domain/paper'

export interface SheetOptions {
  title: string
  look: ReadingLook
  paper: Paper
  imageAddress: (url: string) => string | undefined
}

/** uma imagem da internet que não chega não segura o PDF */
const IMAGE_TIMEOUT = 15_000
/** um bloco até este pedaço da página não é cortado entre duas: vai inteiro para a seguinte */
const WHOLE_UP_TO = 0.4
/** uma imagem ou um diagrama ocupa no máximo este pedaço, para caber com o título e a legenda */
const FIGURE_UP_TO = 0.76

const HEADINGS = 'h1,h2,h3,h4,h5,h6'

/** monta a folha na página e devolve a função que a tira de lá */
export async function layOutSheet(content: string, options: SheetOptions): Promise<() => void> {
  const { title, look, paper } = options
  const sheet = document.createElement('div')
  sheet.className = 'app paper'
  sheet.dataset.theme = 'light'
  sheet.inert = true
  sheet.style.setProperty('--ac', ACCENT)
  sheet.style.width = `${paper.width - 2 * paper.marginX}mm`
  const page = document.createElement('div')
  page.className = 'doc'
  page.dataset.look = look.style
  page.style.setProperty('--fs', `${TEXT_SIZES[look.size] * PAPER_TEXT_SCALE}px`)
  page.innerHTML = markdownToHtml(content)
  sheet.append(page)
  // no programa, quem diz o papel e as margens é o comando que grava
  if (isBrowser) sheet.append(marginsFor(paper))
  document.body.append(sheet)

  const previousTitle = document.title
  // o título da página é o do PDF e, no navegador, o nome sugerido para o arquivo
  document.title = title
  document.documentElement.classList.add('on-paper')
  const remove = () => {
    document.documentElement.classList.remove('on-paper')
    document.title = previousTitle
    sheet.remove()
  }

  try {
    dropScreenTools(page)
    settleFootnotes(page)
    settleLinks(page)
    decorateLead(page)
    await Promise.all([
      loadImages(page, options.imageAddress),
      ...[...page.querySelectorAll<HTMLElement>('.mm')].map((figure) => drawFigure(figure, options.imageAddress)),
      ...[...page.querySelectorAll<HTMLElement>('.fx')].map(drawFormula),
    ])
    await document.fonts.ready
    fitToPages(page, pageHeightOf(paper))
  } catch (error) {
    remove()
    throw error
  }
  return remove
}

function marginsFor({ marginX, marginY }: Paper) {
  const style = document.createElement('style')
  style.textContent = `@page { margin: ${marginY}mm ${marginX}mm }`
  return style
}

/** tira o que só serve para editar e abre o que está recolhido */
function dropScreenTools(page: HTMLElement) {
  page.querySelectorAll('.cm,.fb,.mk,figcaption:empty').forEach((element) => element.remove())
  page.querySelectorAll('[contenteditable]').forEach((element) => element.removeAttribute('contenteditable'))
  page.querySelectorAll('details').forEach((fold) => (fold.open = true))
  // uma quebra no começo ou no fim deixaria uma página em branco
  const isBlank = (element?: Element | null) =>
    !!element &&
    (element.matches('hr.pb') || (element.matches('p') && !element.textContent && !element.querySelector('img,.fx')))
  while (isBlank(page.firstElementChild)) page.firstElementChild!.remove()
  while (isBlank(page.querySelector(':scope>:nth-last-child(1 of :not(.fns))')))
    page.querySelector(':scope>:nth-last-child(1 of :not(.fns))')!.remove()
}

/** o número leva à nota, dentro do próprio PDF */
function settleFootnotes(page: HTMLElement) {
  numberFootnotes(page)
  page.querySelectorAll('.fnb').forEach((button) => button.remove())
  page.querySelectorAll<HTMLElement>('.fns>[data-f]').forEach((note) => (note.id = `nota-${note.dataset.n}`))
  page.querySelectorAll<HTMLElement>('.fnr').forEach((reference) => {
    const id = `nota-${reference.textContent}`
    if (!page.querySelector(`#${CSS.escape(id)}`)) return
    const link = document.createElement('a')
    link.href = `#${id}`
    link.append(...reference.childNodes)
    reference.append(link)
  })
}

/** ficam os links para a internet e para um título do documento; quem recebe o PDF não tem os outros arquivos */
function settleLinks(page: HTMLElement) {
  const headings = [...page.querySelectorAll(HEADINGS)]
  page.querySelectorAll('a').forEach((anchor) => {
    const { url = '' } = linkOf(anchor)
    if (isExternal(url) || anchor.closest('.fnr')) return
    const index =
      url[0] === '#'
        ? headings.findIndex(({ textContent }) => slug(textContent!) === slug(decodeUrl(url.slice(1))))
        : -1
    if (index < 0) return anchor.replaceWith(...anchor.childNodes)
    headings[index].id = `titulo-${index + 1}`
    anchor.setAttribute('href', `#titulo-${index + 1}`)
  })
}

async function loadImages(page: HTMLElement, addressOf: SheetOptions['imageAddress']) {
  decorateImages(page, addressOf, () => {})
  const arrivals = [...page.querySelectorAll('img')].map(async (image) => {
    if (!image.src) return
    // decode() também espera a imagem chegar, e falha se ela não abre
    await image.decode().catch(() => image.closest('figure')?.classList.add('miss'))
  })
  await Promise.race([Promise.all(arrivals), new Promise((resolve) => setTimeout(resolve, IMAGE_TIMEOUT))])
}

async function drawFigure(figure: HTMLElement, resolveImage: SheetOptions['imageAddress']) {
  const source = figure.dataset.src!
  try {
    const show = await drawDiagram(figure.querySelector<HTMLElement>('.dg')!, source, {
      dark: false,
      accent: ACCENT,
      resolveImage,
      isForPaper: true,
    })
    show()
    settleObjectLinks(figure)
  } catch {
    // no papel não há como clicar para corrigir: mostra o código
    const code = document.createElement('pre')
    code.dataset.lang = 'mermaid'
    code.dataset.n = 'Mermaid'
    code.innerHTML = `<code>${highlightCode(source, 'mermaid')}</code>`
    figure.replaceWith(code)
  }
}

/** o objeto que leva a um site continua levando; o que leva a outro documento vira só desenho */
function settleObjectLinks(figure: HTMLElement) {
  figure.querySelectorAll<SVGGElement>('[data-url]').forEach((object) => {
    if (isExternal(object.dataset.url!)) return
    object.querySelector('.gobadge')?.remove()
    // o <a> do Mermaid fica: é ele que diz onde o objeto está
    const link = object.closest('a')
    for (const name of ['href', 'xlink:href']) link?.removeAttribute(name)
  })
}

async function drawFormula(formula: HTMLElement) {
  const source = formula.dataset.src!
  const isBlock = formula.nodeName === 'FIGURE'
  const box = isBlock ? formula.querySelector<HTMLElement>('.fo')! : formula
  if (!source.trim()) return formula.remove()
  try {
    box.innerHTML = await renderFormula(source, isBlock)
  } catch {
    box.textContent = source
    formula.classList.add('bad')
  }
}

/** com tudo no tamanho final, encolhe o que não cabe numa página e decide o que não pode ser cortado */
function fitToPages(page: HTMLElement, pageHeight: number) {
  const figureHeight = Math.floor(pageHeight * FIGURE_UP_TO)
  page.style.setProperty('--figure-height', `${figureHeight}px`)
  page.querySelectorAll<HTMLElement>('.im img').forEach((image) => {
    image.classList.toggle('tall', image.offsetHeight > figureHeight)
  })
  page.querySelectorAll<HTMLElement>('pre,table,blockquote,.fold').forEach((block) => {
    block.classList.toggle('whole', block.offsetHeight <= pageHeight * WHOLE_UP_TO)
  })
  page.querySelectorAll(HEADINGS).forEach(keepWithNext)
}

/** o título vai junto com a figura ou o bloco que vem depois; com um texto, quem cuida disso é o CSS */
function keepWithNext(heading: Element) {
  if (heading.previousElementSibling?.matches(HEADINGS)) return
  const together = [heading]
  let next = heading.nextElementSibling
  for (; next?.matches(HEADINGS); next = next.nextElementSibling) together.push(next)
  if (!next?.matches('figure,.whole')) return
  const group = document.createElement('div')
  group.className = 'whole'
  heading.before(group)
  group.append(...together, next)
}
