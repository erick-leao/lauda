import type { PageWidth, ReadingLook } from '@/types/reading.types'

export const ACCENT = '#0A63D8'

export const TEXT_SIZES = [15, 16, 17, 18.5, 20, 22]
/** o tamanho que aparece como 100% */
export const BASE_TEXT_SIZE = 17
export const PAGE_WIDTHS: Record<PageWidth, number> = { n: 580, m: 680, l: 840 }

export const DEFAULT_LOOK: ReadingLook = { style: 'editorial', size: 2, width: 'm' }

/** a partir daqui os painéis dos lados cabem junto com o texto */
export const WIDE_FROM = 820
export const OUTLINE_FROM = 1120
/** numa aba do VS Code não há lista de arquivos ao lado do texto: cabe mais em menos */
export const TAB_WIDE_FROM = 700
export const TAB_OUTLINE_FROM = 880
