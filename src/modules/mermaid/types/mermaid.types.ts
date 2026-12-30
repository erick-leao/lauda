export type EditableKind = 'flow' | 'seq' | 'state' | 'class' | 'er' | 'mind' | 'c4'
export type KindId = EditableKind | 'gantt' | 'pie' | 'time' | 'other'

export interface DiagramKind {
  id: KindId
  name: string
  hint: string
  /** como a primeira linha do diagrama começa */
  header: RegExp
  icon: string
  /** o texto de um diagrama novo */
  template: string
  /** dá para editar no próprio desenho */
  editable?: boolean
  /** dá para mudar os objetos de lugar */
  movable?: boolean
  /** o que os tipos editados por código oferecem para acrescentar */
  snippets?: { name: string; text: string }[]
}

export interface ShapeOption {
  id: string
  name: string
  icon: string
}

export type Props = Record<string, string>

export interface Point {
  x: number
  y: number
}

export interface GridCell {
  row: number
  column: number
}

export interface DiagramNode {
  id: string
  text: string
  shape: string
  /** o formato ou o texto aparecem no código, mesmo que sejam os de costume */
  declared?: boolean
  /** escrito por extenso, com @{ … }, e não com colchetes */
  longForm?: boolean
  /** o texto é diferente do nome (classes e entidades) */
  labelled?: boolean
  /** a classe em :::nome */
  className?: string
  /** o que mais houver em @{ … } */
  props?: Props
  /** as linhas de dentro de uma classe ou entidade */
  members?: string[]
  /** no mapa mental: o nível e o que vem antes do formato */
  level?: number
  prefix?: string
  /** no C4: com o que é feito e para que serve */
  technology?: string
  description?: string
}

export interface DiagramGroup {
  id: string
  title: string
  direction?: string
  props?: Props
  /** no C4: a palavra que abre o limite, como System_Boundary, o tipo e a descrição dele */
  shape?: string
  technology?: string
  description?: string
}

export interface EdgeItem {
  type: 'edge'
  from: string
  to: string
  label: string
  /** o nome da ligação, em nome@--> */
  edgeId?: string
  props?: Props
  // fluxograma
  line?: 'solid' | 'dotted' | 'thick' | 'hidden'
  length?: number
  start?: string
  end?: string
  /** o sinal da ligação em sequência, classes e entidades */
  operator?: string
  // classes: quantos de cada lado
  fromCount?: string
  toCount?: string
  /** sequência: + ou − ao lado da seta */
  activation?: string
  // C4
  technology?: string
  description?: string
  /** o número de RelIndex */
  order?: string
  /** o que UpdateRelStyle muda: cores e o lugar do texto */
  style?: Props
}

export interface NodeItem {
  type: 'node'
  id: string
  /** mapa mental: ícones e classes da ideia */
  extras?: string[]
}

export interface ClickItem {
  type: 'click'
  id: string
  tip: string
  url?: string
  target?: string
  call?: string
}

export interface StyleItem {
  type: 'style'
  id: string
  css: string
  /** C4: o que mais houver em UpdateElementStyle */
  props?: Props
}

/** uma linha do diagrama, na ordem em que aparece no código */
export type DiagramItem =
  | NodeItem
  | EdgeItem
  | ClickItem
  | StyleItem
  | { type: 'group'; id: string }
  | { type: 'end'; id: string }
  /** o que o Lauda não edita fica como estava */
  | { type: 'raw'; text: string }

export interface Diagram {
  kind: KindId
  /** o que vem antes da primeira linha: configurações e comentários */
  preamble: string[]
  header: string
  items: DiagramItem[]
  nodes: Map<string, DiagramNode>
  groups: Map<string, DiagramGroup>
  /** o grupo em que cada objeto ou grupo está */
  parents: Map<string, string>
  /** todos os objetos de cada grupo, também os dos grupos de dentro */
  members: Map<string, Set<string>>
  /** posições livres, que só o Lauda lê */
  positions: Record<string, Point> | null
  /** linhas e colunas, que o Mermaid também lê */
  grid: Record<string, GridCell> | null
  /** o código já tinha a grade nas configurações */
  hadGrid: boolean
}
