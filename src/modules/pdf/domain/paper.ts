// O papel do PDF: A4, ou Carta onde ela é o comum. As margens deixam a linha com o tamanho que se lê na tela.
import type { Paper } from '../types/pdf.types'

const A4: Paper = { width: 210, height: 297, marginY: 22, marginX: 24 }
const LETTER: Paper = { width: 215.9, height: 279.4, marginY: 21, marginX: 27 }

/** países em que a impressora tem papel Carta */
const LETTER_REGIONS = /[-_](US|CA|MX|CL|CO|CR|GT|PA|PE|PH|PR|SV|VE)\b/i

/** @param languages os idiomas do sistema, com a região, como em navigator.languages */
export const paperFor = (languages: readonly string[]): Paper =>
  LETTER_REGIONS.test(languages.find((language) => /[-_][a-z]{2}\b/i.test(language)) ?? '') ? LETTER : A4

const PIXELS_PER_MM = 96 / 25.4

/** a altura que o texto ocupa numa página, em pixels do CSS */
export const pageHeightOf = (paper: Paper) => (paper.height - 2 * paper.marginY) * PIXELS_PER_MM

/** a letra da tela é grande demais no papel: 100% fica com 11 pontos */
export const PAPER_TEXT_SCALE = 0.87
