export type CalloutKind = 'NOTE' | 'TIP' | 'IMPORTANT' | 'WARNING' | 'CAUTION'

export interface Heading {
  level: number
  text: string
  /** linha do documento, a partir de 0 */
  line: number
}

/** um link para outro documento: [[nome]] ou [texto](endereço) */
export type DocumentLink = { wiki: string; url?: undefined } | { url: string; wiki?: undefined }

/** como a fórmula em bloco está escrita: ```math, $$ numa linha só ou $$ em várias */
export type FormulaForm = 'math' | 'one' | ''
