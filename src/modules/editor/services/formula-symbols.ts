import { t } from '@/config/i18n'

export const FORMULA_SYMBOLS: { label: string; text: string; latex: string }[] = [
  { label: t('Fração'), text: 'a/b', latex: '\\frac{a}{b}' },
  { label: t('Raiz'), text: '√x', latex: '\\sqrt{x}' },
  { label: t('Potência'), text: 'x²', latex: 'x^{2}' },
  { label: t('Índice'), text: 'xₙ', latex: 'x_{n}' },
  { label: t('Soma'), text: '∑', latex: '\\sum_{i=1}^{n} ' },
  { label: t('Integral'), text: '∫', latex: '\\int_{a}^{b} ' },
  { label: t('Multiplicação'), text: '×', latex: '\\times ' },
  { label: t('Pi'), text: 'π', latex: '\\pi ' },
]
