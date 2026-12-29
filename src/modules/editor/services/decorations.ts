// O que se acrescenta ao HTML do documento depois de pronto, porque depende dos outros arquivos da pasta.
import { t } from '@/config/i18n'
import { decodeUrl } from '@/utils/url'
import type { DocumentLink } from '@/modules/markdown'
import { visibleBlocksOf } from './blocks'

const isExternalLink = (url: string) => /^[a-z]+:/i.test(url)

export const linkOf = (anchor: HTMLAnchorElement): DocumentLink =>
  anchor.dataset.w ? { wiki: anchor.dataset.w } : { url: anchor.getAttribute('href') || '' }

/** marca os links para fora e os que apontam para um documento que não existe */
export function decorateLinks(visual: HTMLElement, exists: (link: DocumentLink) => boolean) {
  visual.querySelectorAll('a').forEach((anchor) => {
    // um objeto de diagrama com link também é um <a>, mas do SVG, que não aceita estas mudanças
    if (anchor.closest('svg')) return
    const url = anchor.getAttribute('href') || ''
    const isOut = isExternalLink(url)
    const isFound = isOut || exists(linkOf(anchor))
    anchor.className = !isFound ? 'no' : /^https?:/i.test(url) ? 'ext' : ''
    anchor.title = !isFound ? t('Documento ainda não existe') : isOut ? url : decodeUrl(url)
  })
}

/** dá às imagens o endereço de verdade; as que não existem mostram um aviso no lugar */
export function decorateImages(
  visual: HTMLElement,
  addressOf: (url: string) => string | undefined,
  onLoad: () => void,
) {
  visual.querySelectorAll<HTMLImageElement>('img[data-src]').forEach((image) => {
    const url = image.dataset.src!
    const address = /^(https?|blob):/i.test(url) ? url : addressOf(url)
    if (address && image.getAttribute('src') === address) return
    const markMissing = (isMissing: boolean) => image.closest('figure')?.classList.toggle('miss', isMissing)
    markMissing(!address)
    if (!address) return
    image.onload = onLoad
    image.onerror = () => markMissing(true)
    image.src = address
  })
}

const LONG_ENOUGH = 70

/** o primeiro parágrafo depois do título, se for longo, aparece maior */
export function decorateLead(visual: HTMLElement) {
  const [title, first] = visibleBlocksOf(visual)
  if (title?.nodeName === 'H1' && first?.nodeName === 'P')
    first.classList.toggle('lead', first.textContent!.length > LONG_ENOUGH)
}

/** cada tarefa tem a sua caixa, também as que a pessoa acabou de criar com Enter */
export function ensureCheckboxes(visual: HTMLElement) {
  visual.querySelectorAll('.tasks>li').forEach((item) => {
    if (item.querySelector(':scope>input')) return
    const box = document.createElement('input')
    box.type = 'checkbox'
    box.contentEditable = 'false'
    box.setAttribute('aria-label', t('Concluído'))
    item.prepend(box)
  })
}
