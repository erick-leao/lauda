import type { CalloutKind } from '@/modules/markdown'

export type EditorMode = 'visual' | 'code' | 'split'
export type Pane = 'visual' | 'source'

/** as marcas que são etiquetas do HTML: destaque, sublinhado, sobrescrito, subscrito e tecla */
export type InlineTag = 'mark' | 'u' | 'sup' | 'sub' | 'kbd'

export type HeadingKey = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'
export type ListKey = 'bullets' | 'numbers' | 'tasks'
export type TextFormat = HeadingKey | ListKey | 'bold' | 'italic' | 'strike' | 'code' | 'quote'

/** os botões da barra que abrem um painel */
export type PanelTool = 'table' | 'image' | 'diagram' | 'more'
export type Tool = TextFormat | PanelTool | 'link'

/** o que "Mais opções" insere */
export type MoreInsert = 'divider' | 'page-break' | 'code-block' | 'formula' | 'fold' | 'footnote' | 'comment'
export type MoreOption = MoreInsert | InlineTag | 'inline-formula' | CalloutKind | 'h4' | 'h5' | 'h6'

/** o que está ligado onde o cursor está */
export type ActiveFormats = Partial<Record<TextFormat | InlineTag | 'link' | 'table', boolean>> & {
  callout?: CalloutKind | null
}

export type TableAction =
  'row-above' | 'row-below' | 'row-remove' | 'column-left' | 'column-right' | 'column-remove' | 'table-remove'

export interface CellPosition {
  row: number
  column: number
}

export interface TableCell extends CellPosition {
  table: HTMLTableElement
}
