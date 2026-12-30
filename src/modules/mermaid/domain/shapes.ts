// Os formatos dos objetos: como aparecem nos menus e como se escrevem no Mermaid.
import { t } from '@/config/i18n'
import type { EditableKind, ShapeOption } from '../types/mermaid.types'
import type { C4Header } from './c4'

interface FlowShape {
  name: string
  /** desenho de 24 x 20 */
  icon: string
  /** nome no Mermaid, em @{ shape: … } */
  keyword: string
  /** versão mínima do Mermaid */
  since?: string
}

export const FLOW_SHAPES: Record<string, FlowShape> = {
  rect: { name: t('Processo'), icon: 'M2 4h20v12H2z', keyword: 'rect' },
  round: {
    name: t('Etapa'),
    icon: 'M6 4h12a4 4 0 0 1 4 4v4a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4z',
    keyword: 'rounded',
  },
  stadium: { name: t('Início ou fim'), icon: 'M8 4h8a6 6 0 0 1 0 12H8A6 6 0 0 1 8 4z', keyword: 'stadium' },
  diamond: { name: t('Decisão'), icon: 'M12 1.500L22 10l-10 8.500L2 10z', keyword: 'diam' },
  circle: { name: t('Conexão'), icon: 'M20 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0z', keyword: 'circle' },
  dbl: {
    name: t('Parada§forma'),
    icon: 'M20 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0zM17.300 10a5.300 5.300 0 1 1-10.600 0 5.300 5.300 0 0 1 10.600 0z',
    keyword: 'dbl-circ',
  },
  hex: { name: t('Preparação'), icon: 'M6 4h12l4 6-4 6H6l-4-6z', keyword: 'hex' },
  flag: { name: t('Observação'), icon: 'M2 4h20v12H2l5-6z', keyword: 'odd' },
  text: { name: t('Só texto'), icon: 'M6 5V3.500h12V5M12 3.500v13M9.500 16.500h5', keyword: 'text' },
  sub: { name: t('Subprocesso'), icon: 'M2 4h20v12H2zM5.500 4v12M18.500 4v12', keyword: 'fr-rect' },
  para: { name: t('Entrada ou saída'), icon: 'M6.500 4H22l-4.500 12H2z', keyword: 'lean-r' },
  para2: { name: t('Saída ou entrada'), icon: 'M2 4h15.500L22 16H6.500z', keyword: 'lean-l' },
  trap: { name: t('Ação prioritária'), icon: 'M6.500 4h11L22 16H2z', keyword: 'trap-b' },
  trap2: { name: t('Operação manual'), icon: 'M2 4h20l-4.500 12h-11z', keyword: 'trap-t' },
  'sl-rect': { name: t('Entrada manual'), icon: 'M2 8.500L22 4v12H2z', keyword: 'sl-rect' },
  'lin-rect': { name: t('Processo com linha'), icon: 'M2 4h20v12H2zM5.500 4v12', keyword: 'lin-rect' },
  'div-rect': { name: t('Processo dividido'), icon: 'M2 4h20v12H2zM2 7.500h20', keyword: 'div-rect' },
  'tag-rect': { name: t('Processo marcado'), icon: 'M2 4h20v12H2zM16.500 16l5.500-5.500', keyword: 'tag-rect' },
  'st-rect': {
    name: t('Vários processos'),
    icon: 'M2 7.500h15.500v9H2zM4.500 7.500V5H20v9h-2.500M7 5V2.500h15.500v9H20',
    keyword: 'st-rect',
  },
  'notch-rect': { name: t('Cartão'), icon: 'M6 4h16v12H2V8z', keyword: 'notch-rect' },
  'notch-pent': { name: t('Limite de repetição'), icon: 'M6 4h12l4 4v8H2V8z', keyword: 'notch-pent' },
  delay: { name: t('Espera'), icon: 'M3 4h11a6 6 0 0 1 0 12H3z', keyword: 'delay' },
  'curv-trap': { name: t('Tela'), icon: 'M6.500 4H16a6 6 0 0 1 0 12H6.500L2 10z', keyword: 'curv-trap' },
  cyl: {
    name: t('Banco de dados'),
    icon: 'M5 5c0-3.300 14-3.300 14 0v10c0 3.300-14 3.300-14 0zM5 5c0 3.300 14 3.300 14 0',
    keyword: 'cyl',
  },
  'lin-cyl': {
    name: t('Disco'),
    icon: 'M5 5c0-3.300 14-3.300 14 0v10c0 3.300-14 3.300-14 0zM5 5c0 3.300 14 3.300 14 0M5 8.500c0 3.300 14 3.300 14 0',
    keyword: 'lin-cyl',
  },
  'h-cyl': {
    name: t('Acesso direto'),
    icon: 'M5.500 4h13c3.300 0 3.300 12 0 12h-13c-3.300 0-3.300-12 0-12zM18.500 4c-3.300 0-3.300 12 0 12',
    keyword: 'h-cyl',
  },
  'bow-rect': {
    name: t('Dados guardados'),
    icon: 'M6 4h16c-3 3-3 9 0 12H6C1.500 13 1.500 7 6 4z',
    keyword: 'bow-rect',
  },
  'win-pane': { name: t('Memória interna'), icon: 'M2 4h20v12H2zM2 7.500h20M5.500 4v12', keyword: 'win-pane' },
  datastore: {
    name: t('Depósito de dados'),
    icon: 'M2 4.500h20M2 15.500h20M6 10h12',
    keyword: 'datastore',
    since: '11.17',
  },
  bucket: {
    name: t('Armazenamento'),
    icon: 'M4 5c0-2.500 16-2.500 16 0l-2.500 11c-.8 2-10.200 2-11 0zM4 5c0 2.500 16 2.500 16 0',
    keyword: 'bucket',
    since: '11.17',
  },
  doc: { name: t('Documento'), icon: 'M2 4h20v11c-4-2-7-2-10 0s-7 2-10 0z', keyword: 'doc' },
  docs: {
    name: t('Vários documentos'),
    icon: 'M2 7.500h15.500v8.500c-3-1.700-5.200-1.500-7.700 0s-5.300 1.500-7.800 0zM4.500 7.500V5H20v8.500l-2.500-.6M7 5V2.500h15.500V11L20 10.400',
    keyword: 'docs',
  },
  'lin-doc': {
    name: t('Documento com linha'),
    icon: 'M2 4h20v11c-4-2-7-2-10 0s-7 2-10 0zM5.500 4v11.700',
    keyword: 'lin-doc',
  },
  'tag-doc': {
    name: t('Documento marcado'),
    icon: 'M2 4h20v11c-4-2-7-2-10 0s-7 2-10 0zM16.500 13.600L22 9.500',
    keyword: 'tag-doc',
  },
  tape: { name: t('Fita de papel'), icon: 'M2 5c4 2 7 2 10 0s7-2 10 0v10c-3-2-7-2-10 0s-6 2-10 0z', keyword: 'flag' },
  folder: {
    name: t('Pasta'),
    icon: 'M2 16V5.500A1.500 1.500 0 0 1 3.500 4h5L10.500 6.500H22V16z',
    keyword: 'folder',
    since: '11.17',
  },
  'sm-circ': {
    name: t('Ponto de início'),
    icon: 'M15.500 10a3.500 3.500 0 1 1-7 0 3.500 3.500 0 0 1 7 0z',
    keyword: 'sm-circ',
  },
  'fr-circ': {
    name: t('Ponto de fim'),
    icon: 'M18 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0zM14.500 10a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0z',
    keyword: 'fr-circ',
  },
  'f-circ': { name: t('Junção'), icon: 'M14 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM12 9.500v1', keyword: 'f-circ' },
  'cross-circ': {
    name: t('Resumo'),
    icon: 'M20 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0zM6.300 4.300l11.400 11.400M17.700 4.300L6.300 15.700',
    keyword: 'cross-circ',
  },
  fork: { name: t('Separar ou juntar'), icon: 'M3 8.500h18v3H3z', keyword: 'fork' },
  hourglass: { name: t('Intercalar'), icon: 'M6 3h12L6 17h12z', keyword: 'hourglass' },
  bolt: { name: t('Comunicação'), icon: 'M14.500 2L7 11h5l-2.500 7L17 9h-5z', keyword: 'bolt' },
  tri: { name: t('Extrair'), icon: 'M12 3l9 14H3z', keyword: 'tri' },
  'flip-tri': { name: t('Arquivo manual'), icon: 'M3 3h18l-9 14z', keyword: 'flip-tri' },
  brace: {
    name: t('Comentário'),
    icon: 'M8 3c-2.500 0-2.500 1-2.500 3.500S4.500 10 3 10c1.500 0 2.500 1 2.500 3.500S5.500 17 8 17M11.500 6.500H21M11.500 10H21M11.500 13.500H17',
    keyword: 'brace',
  },
  'brace-r': {
    name: t('Comentário à direita'),
    icon: 'M16 3c2.500 0 2.500 1 2.500 3.500S19.500 10 21 10c-1.500 0-2.500 1-2.500 3.500S18.500 17 16 17M3 6.500h9.500M3 10h9.500M3 13.500H9',
    keyword: 'brace-r',
  },
  braces: {
    name: t('Entre chaves'),
    icon: 'M7 3C4.500 3 4.500 4 4.500 6.500S3.500 10 2 10c1.500 0 2.500 1 2.500 3.500S4.500 17 7 17M17 3c2.500 0 2.500 1 2.500 3.500S20.500 10 22 10c-1.500 0-2.500 1-2.500 3.500S19.500 17 17 17M8.500 8h7M8.500 12h7',
    keyword: 'braces',
  },
  bang: {
    name: t('Destaque§forma'),
    icon: 'M12 1.500l2 3.600 4.600-1.600-.6 4.300 4 2.200-4 2.200.6 4.300-4.600-1.600-2 3.600-2-3.600-4.600 1.600.6-4.300-4-2.200 4-2.200-.6-4.300L10 5.100z',
    keyword: 'bang',
  },
  cloud: {
    name: t('Nuvem'),
    icon: 'M7 16a4 4 0 0 1-.500-8 5.500 5.500 0 0 1 10.500-1 4.500 4.500 0 0 1 0 9z',
    keyword: 'cloud',
  },
  person: {
    name: t('Pessoa'),
    icon: 'M15 5.500a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM4.500 17c0-4 3-6 7.500-6s7.500 2 7.500 6z',
    keyword: 'person',
    since: '11.17',
  },
  browser: {
    name: t('Navegador'),
    icon: 'M2 3h20v14H2zM2 7h20M4.800 5h.01M7.300 5h.01',
    keyword: 'browser',
    since: '11.17',
  },
  console: {
    name: t('Terminal'),
    icon: 'M2 3h20v14H2zM5.500 7.500L8.500 10l-3 2.500M11.500 13H16',
    keyword: 'console',
    since: '11.17',
  },
}

/** os formatos que têm uma escrita curta, como A[texto] */
export const BRACKETS: Record<string, [open: string, close: string]> = {
  rect: ['[', ']'],
  round: ['(', ')'],
  stadium: ['([', '])'],
  diamond: ['{', '}'],
  cyl: ['[(', ')]'],
  circle: ['((', '))'],
  hex: ['{{', '}}'],
  para: ['[/', '/]'],
  sub: ['[[', ']]'],
  flag: ['>', ']'],
  trap: ['[/', '\\]'],
  para2: ['[\\', '\\]'],
  trap2: ['[\\', '/]'],
  dbl: ['(((', ')))'],
}

/** a ordem de leitura: do sinal mais comprido para o mais curto */
export const BRACKET_ORDER = [
  'dbl',
  'circle',
  'stadium',
  'cyl',
  'sub',
  'hex',
  'para',
  'trap',
  'para2',
  'trap2',
  'flag',
  'round',
  'diamond',
  'rect',
]

export const SHAPE_GALLERY: { name: string; shapes: string[] }[] = [
  { name: t('Básicos'), shapes: ['rect', 'round', 'stadium', 'diamond', 'circle', 'dbl', 'hex', 'flag', 'text'] },
  {
    name: t('Processos'),
    shapes: [
      'sub',
      'para',
      'para2',
      'trap',
      'trap2',
      'sl-rect',
      'lin-rect',
      'div-rect',
      'tag-rect',
      'st-rect',
      'notch-rect',
      'notch-pent',
      'delay',
      'curv-trap',
    ],
  },
  { name: t('Dados'), shapes: ['cyl', 'lin-cyl', 'h-cyl', 'bow-rect', 'win-pane', 'datastore', 'bucket'] },
  { name: t('Documentos'), shapes: ['doc', 'docs', 'lin-doc', 'tag-doc', 'tape', 'folder'] },
  {
    name: t('Pontos e sinais'),
    shapes: ['sm-circ', 'fr-circ', 'f-circ', 'cross-circ', 'fork', 'hourglass', 'bolt', 'tri', 'flip-tri'],
  },
  { name: t('Comentários'), shapes: ['brace', 'brace-r', 'braces', 'bang', 'cloud'] },
  { name: t('Pessoas e telas'), shapes: ['person', 'browser', 'console'] },
]

/** formatos que não mostram texto */
export const TEXTLESS_SHAPES = new Set(['sm-circ', 'fr-circ', 'f-circ', 'cross-circ', 'fork', 'hourglass', 'bolt'])

// os outros nomes que o Mermaid aceita para cada formato
const OTHER_KEYWORDS: Record<string, string> = {
  rect: 'proc process rectangle squareRect',
  round: 'event roundedRect',
  stadium: 'terminal pill',
  sub: 'subprocess subproc framed-rectangle subroutine',
  cyl: 'db database cylinder',
  datastore: 'data-store',
  folder: 'directory',
  circle: 'circ',
  diamond: 'decision diamond question',
  hex: 'hexagon prepare',
  para: 'lean-right in-out lean_right',
  para2: 'lean-left out-in lean_left',
  trap: 'priority trapezoid-bottom trapezoid',
  trap2: 'manual trapezoid-top inv-trapezoid inv_trapezoid',
  dbl: 'double-circle doublecircle',
  'notch-rect': 'card notched-rectangle',
  'lin-rect': 'lined-rectangle lined-process lin-proc shaded-process',
  'sm-circ': 'start small-circle',
  'fr-circ': 'stop framed-circle',
  fork: 'join',
  hourglass: 'collate',
  brace: 'comment brace-l',
  bolt: 'com-link lightning-bolt',
  doc: 'document',
  delay: 'half-rounded-rectangle',
  'h-cyl': 'das horizontal-cylinder',
  'lin-cyl': 'disk lined-cylinder',
  'curv-trap': 'curved-trapezoid display',
  'div-rect': 'div-proc divided-rectangle divided-process',
  tri: 'extract triangle',
  'win-pane': 'internal-storage window-pane',
  'f-circ': 'junction filled-circle',
  'notch-pent': 'loop-limit notched-pentagon',
  'flip-tri': 'manual-file flipped-triangle',
  'sl-rect': 'manual-input sloped-rectangle',
  docs: 'documents st-doc stacked-document',
  'st-rect': 'procs processes stacked-rectangle',
  'bow-rect': 'stored-data bow-tie-rectangle',
  'cross-circ': 'summary crossed-circle',
  'tag-doc': 'tagged-document',
  'tag-rect': 'tagged-rectangle tag-proc tagged-process',
  tape: 'paper-tape',
  flag: 'rect_left_inv_arrow',
  'lin-doc': 'lined-document',
}

const SHAPE_BY_KEYWORD: Record<string, string> = {}
for (const [shape, { keyword }] of Object.entries(FLOW_SHAPES)) SHAPE_BY_KEYWORD[keyword] = shape
for (const [shape, keywords] of Object.entries(OTHER_KEYWORDS))
  for (const keyword of keywords.split(' ')) SHAPE_BY_KEYWORD[keyword] = shape

export const shapeByKeyword = (keyword: string): string | undefined => SHAPE_BY_KEYWORD[keyword]

const COMMON_FLOW_SHAPES = ['rect', 'round', 'stadium', 'diamond', 'cyl', 'para', 'hex', 'sub', 'circle', 'flag']

const DATABASE_ICON = FLOW_SHAPES.cyl.icon
const QUEUE_ICON = FLOW_SHAPES['h-cyl'].icon

/** os formatos do menu de cada tipo de diagrama */
export const SHAPE_OPTIONS: Record<EditableKind, ShapeOption[]> = {
  flow: COMMON_FLOW_SHAPES.map((id) => ({ id, name: FLOW_SHAPES[id].name, icon: FLOW_SHAPES[id].icon })),
  state: [
    { id: 'state', name: t('Estado'), icon: 'M6 4h12a4 4 0 0 1 4 4v4a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4z' },
    { id: 'choice', name: t('Decisão'), icon: 'M12 2l9 8-9 8-9-8z' },
    { id: 'start', name: t('Início'), icon: 'M16 10a4 4 0 1 1-8 0 4 4 0 0 1 8 0z' },
    {
      id: 'end',
      name: t('Fim'),
      icon: 'M18 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0zM14.500 10a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0z',
    },
  ],
  class: [{ id: 'class', name: t('Classe'), icon: 'M3 2.500h18v15H3zM3 7h18M3 12h18' }],
  er: [{ id: 'entity', name: t('Entidade'), icon: 'M3 3h18v14H3zM3 7.500h18M11 7.500V17' }],
  seq: [
    { id: 'participant', name: t('Participante'), icon: 'M3 5h18v10H3z' },
    {
      id: 'actor',
      name: t('Pessoa'),
      icon: 'M14.500 5a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0zM12 7.500V13M7.500 9.500h9M12 13l-4 5M12 13l4 5',
    },
  ],
  mind: [
    { id: 'none', name: t('Texto'), icon: 'M5 5h14M12 5v11' },
    { id: 'rect', name: t('Retângulo'), icon: 'M2 4h20v12H2z' },
    { id: 'round', name: t('Arredondado'), icon: 'M8 4h8a6 6 0 0 1 0 12H8A6 6 0 0 1 8 4z' },
    { id: 'circle', name: t('Círculo'), icon: 'M20 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0z' },
    { id: 'cloud', name: t('Nuvem'), icon: 'M7 16a4 4 0 0 1-.500-8 5.500 5.500 0 0 1 10.500-1 4.500 4.500 0 0 1 0 9z' },
    { id: 'hex', name: t('Hexágono'), icon: 'M6 4h12l4 6-4 6H6l-4-6z' },
  ],
  c4: [
    {
      id: 'Person',
      name: t('Pessoa'),
      icon: 'M15 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM5 17v-2.500a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4V17z',
    },
    { id: 'System', name: t('Sistema'), icon: 'M2 4h20v12H2z' },
    { id: 'SystemDb', name: t('Sistema de dados'), icon: DATABASE_ICON },
    { id: 'SystemQueue', name: t('Sistema de filas'), icon: QUEUE_ICON },
    { id: 'Container', name: t('Contêiner'), icon: 'M2 3h20v14H2zM2 7h20M4.500 5h.01M7 5h.01' },
    { id: 'ContainerDb', name: t('Banco de dados'), icon: DATABASE_ICON },
    { id: 'ContainerQueue', name: t('Fila'), icon: QUEUE_ICON },
    { id: 'Component', name: t('Componente'), icon: 'M6 3h16v14H6zM2.500 6h6v2.500h-6zM2.500 11.500h6V14h-6z' },
    { id: 'ComponentDb', name: t('Componente de dados'), icon: DATABASE_ICON },
    { id: 'ComponentQueue', name: t('Componente de fila'), icon: QUEUE_ICON },
  ],
}

const optionsOf = (...ids: string[]) => ids.map((id) => SHAPE_OPTIONS.c4.find((option) => option.id === id)!)

/** o que cada nível do C4 costuma mostrar; os outros objetos também valem, pelo tipo ou pelo código */
export const C4_OPTIONS: Record<C4Header, ShapeOption[]> = {
  C4Context: optionsOf('Person', 'System', 'SystemDb', 'SystemQueue'),
  C4Container: optionsOf('Person', 'System', 'Container', 'ContainerDb', 'ContainerQueue'),
  C4Component: optionsOf('Person', 'System', 'Container', 'Component', 'ComponentDb', 'ComponentQueue'),
  C4Dynamic: optionsOf('Person', 'System', 'Container', 'ContainerDb', 'ContainerQueue', 'Component'),
  C4Deployment: optionsOf('Container', 'ContainerDb', 'ContainerQueue', 'System'),
}
