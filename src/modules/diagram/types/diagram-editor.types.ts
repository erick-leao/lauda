import type { Point } from '@/modules/mermaid'

/** o que está escolhido no desenho */
export type Selection =
  | { type: 'node'; id: string }
  | { type: 'many'; ids: string[] }
  /** a posição da ligação no código */
  | { type: 'edge'; index: number }

export type Side = 'top' | 'right' | 'bottom' | 'left'

/** quem arruma os objetos: o Mermaid, a grade de linhas e colunas ou a mão de quem desenha */
export type PositionMode = 'auto' | 'grid' | 'free'

export type EdgeAnimation = 'slow' | 'fast' | 'step'

/** onde a folha do desenho está e de que tamanho aparece */
export interface Viewport extends Point {
  scale: number
}

/** um ponto na área do editor, com o mesmo ponto nas medidas do desenho */
export interface CanvasPoint extends Point {
  inDrawing: Point
}

export interface EdgeGeometry {
  start: Point
  end: Point
  middle: Point
}

/** de onde sai a ligação que vai nascer */
export interface LinkOrigin {
  from: string
  /** o lado do objeto; na sequência não há lado, e sim a altura na linha da vida */
  side?: Side
  y?: number | null
}

/** o painel que cria um objeto, solto ou já ligado a outro */
export interface NewNodePanel extends Partial<LinkOrigin> {
  type: 'new'
  /** o ponto da área do editor em que o painel se abre */
  x: number
  y: number
  origin?: LinkOrigin
  /** onde o objeto vai ficar, nas medidas do desenho */
  at?: Point | null
  showsAll?: boolean
}

export type EdgePanelType =
  'line' | 'ends' | 'animation' | 'edge-color' | 'relation' | 'message' | 'from-count' | 'to-count'

export type EditorPanel =
  | NewNodePanel
  | { type: 'shape'; showsAll?: boolean }
  | { type: 'inside' | 'direction' | 'boundary' | 'color' | 'fields' | 'link' | 'details' }
  | { type: EdgePanelType }

export type PanelType = EditorPanel['type']

/** os menus que não dependem do que está escolhido */
export type EditorMenu = 'kinds' | 'positions' | 'gallery'

/** a bolinha de cor de um botão */
export interface Swatch {
  fill: string
  ring: string
}

export interface BarItem {
  label: string
  icon?: string
  text?: string
  swatch?: Swatch
  /** o painel que o botão abre */
  panel?: PanelType
  isOn?: boolean
  isDanger?: boolean
  run: () => void
}

export interface PanelOption {
  label: string
  icon?: string
  swatch?: Swatch
  /** a versão do Mermaid que o leitor precisa ter */
  since?: string
  isOn?: boolean
  run: () => void
}

export interface PanelSection {
  title?: string
  /** o nome da opção em uso, ao lado do título */
  value?: string
  options: PanelOption[]
}

/** list: ícone e nome, icons: só o ícone, colors: só a cor */
export type PanelLayout = 'list' | 'icons' | 'colors'

export interface PanelContent {
  title: string
  layout: PanelLayout
  columns: number
  sections: PanelSection[]
  help?: string
  stepper?: { label: string; canDecrease: boolean; decrease: () => void; increase: () => void }
}

/** um diagrama novo que mostra um objeto por dentro */
export interface NewDetail {
  title: string
  source: string
  /** o diagrama de agora, com o objeto apontando para o endereço do novo */
  linkedBy: (url: string) => string
}

/** outro documento da pasta ou uma parte deste, para o link de um objeto */
export interface LinkTarget {
  name: string
  detail: string
  url: string
}

/** o que o ponteiro está fazendo desde que o botão foi apertado */
export interface Gesture {
  /** o ponteiro andou o bastante para não ser só um clique */
  move: (point: CanvasPoint) => void
  /** foi solto depois de andar */
  drop: (point: CanvasPoint, e: PointerEvent) => void
  /** foi solto sem andar */
  click?: () => void
  /** o sistema tomou o ponteiro no meio do caminho */
  cancel?: () => void
}
