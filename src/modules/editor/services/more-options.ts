// "Mais opções": o que o Markdown aceita além do que está na barra.
import { t } from '@/config/i18n'
import type { CalloutKind } from '@/modules/markdown'
import type { InlineTag, MoreInsert } from '../types/editor.types'

export interface InsertOption {
  option: MoreInsert
  label: string
  icon: string
  /** como se escreve no Markdown, ou uma explicação curta */
  hint: string
  isCode?: boolean
  tip: string
}

export const INSERT_OPTIONS: InsertOption[] = [
  {
    option: 'divider',
    label: t('Linha divisória'),
    icon: 'M3 10h14M6 5h8M6 15h8',
    hint: '---',
    isCode: true,
    tip: t('Separa duas partes do texto'),
  },
  {
    option: 'page-break',
    label: t('Quebra de página'),
    icon: 'M5 7V3.5h10V7M5 13v3.5h10V13M2.5 10h2M7 10h2M11 10h2M15.5 10h2',
    hint: t('ao imprimir'),
    tip: t('Começa uma página nova na impressão e no PDF'),
  },
  {
    option: 'code-block',
    label: t('Bloco de código'),
    icon: 'M3 4.5h14v11H3zM6.5 8l2 2-2 2M10.5 12.5h3',
    hint: '```',
    isCode: true,
    tip: t('Trecho de código com cores por linguagem'),
  },
  {
    option: 'formula',
    label: t('Fórmula'),
    icon: 'M15 5V3.5H5L10.5 10 5 16.5h10V15',
    hint: '$$',
    isCode: true,
    tip: t('Fórmula matemática em uma linha só dela'),
  },
  {
    option: 'fold',
    label: t('Seção recolhível'),
    icon: 'M4 4.5l3 2.5-3 2.5M10 7h7M10 11h7M10 15h5',
    hint: '<details>',
    isCode: true,
    tip: t('Texto que abre e fecha com um clique na seta'),
  },
  {
    option: 'footnote',
    label: t('Nota de rodapé'),
    icon: 'M3 5h8M3 9h6M3 16h14M15 4v5M13.5 5l1.5-1',
    hint: '[^1]',
    isCode: true,
    tip: t('Número no texto e explicação no fim do documento'),
  },
  {
    option: 'comment',
    label: t('Comentário'),
    icon: 'M4 4h12v9H9.5L6 16v-3H4z',
    hint: t('não aparece'),
    tip: t('Anotação que só aparece no código, fora da leitura'),
  },
]

export const TEXT_OPTIONS: { option: InlineTag | 'inline-formula'; label: string; icon: string }[] = [
  { option: 'mark', label: t('Destaque'), icon: 'M4 16.5h12M7 12.5l-.5-2.5 6-6.5 3 3-6 6.5z' },
  { option: 'u', label: t('Sublinhado'), icon: 'M6 3.5v5.5a4 4 0 0 0 8 0V3.5M5 16.5h10' },
  {
    option: 'sup',
    label: t('Sobrescrito'),
    icon: 'M3.5 7l6 8.5M9.5 7l-6 8.5M13 4.5c.4-1.6 3-1.5 3 .1 0 1.2-3 2-3 3.4h3.2',
  },
  {
    option: 'sub',
    label: t('Subscrito'),
    icon: 'M3.5 4l6 8.5M9.5 4l-6 8.5M13 13c.4-1.6 3-1.5 3 .1 0 1.2-3 2-3 3.4h3.2',
  },
  {
    option: 'kbd',
    label: t('Tecla'),
    icon: 'M3.5 4.5h13v11h-13zM7.5 7.5v5M12 7.5l-4 3M9.5 9.5l2.7 3',
  },
  {
    option: 'inline-formula',
    label: t('Fórmula na linha'),
    icon: 'M4 14c2 0 2-8 5-8M5 9.5h4M11 9l5 6M16 9l-5 6',
  },
]

export const CALLOUT_COLORS: Record<CalloutKind, string> = {
  NOTE: 'var(--ac)',
  TIP: '#12805C',
  IMPORTANT: '#7A4FD0',
  WARNING: '#B96A00',
  CAUTION: '#C8372D',
}

export const SMALL_HEADINGS = (['h4', 'h5', 'h6'] as const).map((option) => ({
  option,
  text: t('T{0}', option[1]),
  label: t('Título {0}', option[1]),
}))
