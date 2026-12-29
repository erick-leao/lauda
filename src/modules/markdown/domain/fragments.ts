// Os pedaços prontos do documento no modo Visual. As classes e os data-* são o que o CSS do documento,
// o editor e a volta para Markdown (serialize.ts) reconhecem.
import { t } from '@/config/i18n'
import { kindNameOf } from '@/modules/mermaid'
import { escapeHtml } from '@/utils/text'
import type { CalloutKind, FormulaForm } from '../types/markdown.types'
import { calloutAttributes } from './callouts'

const button = (action: string, text: string) => `<button type="button" data-a="${action}">${text}</button>`

const actions = (...buttons: string[]) => `<div class="fb">${buttons.join('')}</div>`

export const footnoteRef = (id: string) => `<sup class="fnr" contenteditable="false" data-f="${id}">${id}</sup>`

export const diagramFigure = (source: string) =>
  `<figure class="mm" contenteditable="false" data-src="${escapeHtml(source)}"><div class="dg"></div>` +
  `<span class="mk">${escapeHtml(kindNameOf(source))}</span>` +
  `${actions(button('open', t('Expandir e editar')), button('del', t('Remover')))}</figure>`

export const formulaFigure = (source: string, form: FormulaForm = '') =>
  `<figure class="fx" contenteditable="false" data-src="${escapeHtml(source)}"${form ? ` data-w="${form}"` : ''}>` +
  `<div class="fo"></div>${actions(button('fx', t('Editar')), button('del', t('Remover')))}</figure>`

export const imageFigure = (alt: string, url: string) =>
  `<figure class="im" contenteditable="false" data-src="${escapeHtml(url)}">` +
  `<img data-src="${escapeHtml(url)}" alt="${escapeHtml(alt)}">` +
  `<figcaption contenteditable="true">${escapeHtml(alt)}</figcaption>${actions(button('del', t('Remover')))}</figure>`

export const calloutBlock = (kind: CalloutKind, html: string) =>
  `<blockquote${calloutAttributes(kind)}>${html}</blockquote>`

export function emptyTableHtml(rows: number, columns: number) {
  const row = (tag: string) => `<tr>${`<${tag}><br></${tag}>`.repeat(columns)}</tr>`
  return `<table><thead>${row('th')}</thead><tbody>${row('td').repeat(rows - 1)}</tbody></table>`
}

export function emptyTableMarkdown(rows: number, columns: number) {
  const row = '|' + '  |'.repeat(columns)
  return [row, '|' + ' --- |'.repeat(columns), ...Array(rows - 1).fill(row)].join('\n')
}
