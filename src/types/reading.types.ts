export type Theme = 'light' | 'dark'
export type ReadingStyle = 'editorial' | 'moderno' | 'livro'
export type PageWidth = 'n' | 'm' | 'l'

export interface ReadingLook {
  style: ReadingStyle
  /** posição em TEXT_SIZES */
  size: number
  width: PageWidth
}
