// As escolhas da leitura, com os nomes que aparecem na tela.
import type { PageWidth, ReadingStyle } from '@/types/reading.types'
import { t } from './i18n'

export const READING_STYLES: { value: ReadingStyle; label: string }[] = [
  { value: 'editorial', label: t('Editorial') },
  { value: 'moderno', label: t('Moderno') },
  { value: 'livro', label: t('Livro') },
]

export const PAGE_WIDTH_OPTIONS: { value: PageWidth; label: string }[] = [
  { value: 'n', label: t('Estreita') },
  { value: 'm', label: t('Média') },
  { value: 'l', label: t('Larga') },
]
