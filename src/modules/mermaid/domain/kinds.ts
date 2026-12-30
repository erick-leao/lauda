import { t } from '@/config/i18n'
import type { DiagramKind, KindId } from '../types/mermaid.types'
import { C4_LEVELS } from './c4'

const twoDigits = (value: number) => String(value).padStart(2, '0')

export function today() {
  const date = new Date()
  return `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`
}

/** os tipos de diagrama que o Lauda oferece; os outros que o Mermaid conhece são só desenhados */
export const KINDS: DiagramKind[] = [
  {
    id: 'flow',
    name: t('Fluxograma'),
    hint: t('Passos e decisões'),
    header: /^(flowchart|graph)\b/,
    editable: true,
    movable: true,
    icon: 'M3 3h6v4H3zM15 3h6v4h-6zM9 17h6v4H9zM6 7v5h12V7M12 12v5',
    template: t(
      'flowchart LR\n  A([Início]) --> B{Decisão}\n  B -->|Sim| C[Fazer]\n  B -->|Não| D[Revisar]\n  C --> E([Fim])\n  D --> E',
    ),
  },
  {
    id: 'seq',
    name: t('Sequência'),
    hint: t('Mensagens entre partes'),
    header: /^sequenceDiagram\b/,
    editable: true,
    icon: 'M3 3h6v4H3zM15 3h6v4h-6zM6 7v14M18 7v14M6 12h11M15 10l2.500 2-2.500 2',
    template: t(
      'sequenceDiagram\n  participant A as Cliente\n  participant B as Sistema\n  A->>B: Faz o pedido\n  B-->>A: Confirma',
    ),
  },
  {
    id: 'state',
    name: t('Estados'),
    hint: t('Situações e mudanças'),
    header: /^stateDiagram(-v2)?\b/,
    editable: true,
    movable: true,
    icon: 'M5 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM5 12h4M9 8h8v8H9zM17 12h3M23.500 12a1.800 1.800 0 1 1-3.600 0 1.800 1.800 0 0 1 3.600 0z',
    template: t(
      'stateDiagram-v2\n  direction LR\n  [*] --> Rascunho\n  Rascunho --> Publicado : aprovar\n  Publicado --> Rascunho : revisar\n  Publicado --> [*]',
    ),
  },
  {
    id: 'class',
    name: t('Classes'),
    hint: t('Estrutura de um sistema'),
    header: /^classDiagram(-v2)?\b/,
    editable: true,
    movable: true,
    icon: 'M3 4h18v16H3zM3 9h18M3 14h18',
    template: t(
      'classDiagram\n  class Documento {\n    +titulo\n    +salvar()\n  }\n  class Nota {\n    +texto\n  }\n  Documento <|-- Nota',
    ),
  },
  {
    id: 'er',
    name: t('Entidades'),
    hint: t('Tabelas e relações'),
    header: /^erDiagram\b/,
    editable: true,
    movable: true,
    icon: 'M3 5h7v7H3zM14 12h7v7h-7zM3 8h7M14 15h7M10 8.500h7.500V12',
    template: t(
      'erDiagram\n  CLIENTE {\n    int id PK\n    string nome\n  }\n  PEDIDO {\n    int id PK\n    date data\n  }\n  CLIENTE ||--o{ PEDIDO : faz',
    ),
  },
  {
    id: 'mind',
    name: t('Mapa mental'),
    hint: t('Ideias que se ramificam'),
    header: /^mindmap\b/,
    editable: true,
    icon: 'M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM9.500 10L5 6M9.500 14L5 18M14.500 10L19 6M14.500 14L19 18',
    template: t('mindmap\n  root((Ideia central))\n    Primeira\n      Detalhe\n    Segunda\n    Terceira'),
  },
  {
    id: 'c4',
    name: 'C4',
    hint: t('Um sistema e as partes dele'),
    header: /^C4(Context|Container|Component|Dynamic|Deployment)\b/,
    editable: true,
    movable: true,
    icon: 'M14.500 4.500a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0zM12 7v5M3 15h7v6H3zM14 15h7v6h-7zM6.500 15v-3h11v3',
    template: t(
      'C4Context\n  Person(cliente, "Cliente", "Quem compra")\n  System(loja, "Loja", "Mostra os produtos e recebe os pedidos")\n  System_Ext(pagamento, "Pagamento", "Cobra o cartão")\n  Rel(cliente, loja, "Compra")\n  Rel(loja, pagamento, "Cobra")',
    ),
  },
  {
    id: 'gantt',
    name: t('Cronograma'),
    hint: t('Tarefas no tempo'),
    header: /^gantt\b/,
    icon: 'M3 5h9M7 10h9M11 15h9M3 20h18',
    snippets: [
      { name: t('Tarefa'), text: t('  Nova tarefa :3d') },
      { name: t('Seção'), text: t('  section Nova seção') },
    ],
    template: t(
      'gantt\n  dateFormat YYYY-MM-DD\n  axisFormat %d/%m\n  section Preparar\n  Pesquisa :a, {0}, 4d\n  Desenho :b, after a, 5d\n  section Fazer\n  Construção :c, after b, 8d',
      today(),
    ),
  },
  {
    id: 'pie',
    name: t('Pizza'),
    hint: t('Partes de um todo'),
    header: /^pie\b/,
    icon: 'M12 3a9 9 0 1 0 9 9h-9zM15 3.500A9 9 0 0 1 20.500 9H15z',
    snippets: [{ name: t('Fatia'), text: t('  "Nova fatia" : 10') }],
    template: t('pie showData\n  "Leitura" : 45\n  "Escrita" : 35\n  "Revisão" : 20'),
  },
  {
    id: 'time',
    name: t('Linha do tempo'),
    hint: t('Fatos em ordem'),
    header: /^timeline\b/,
    icon: 'M2 12h20M6 12V7M12 12v5M18 12V7M6 5.500h.01M12 18.500h.01M18 5.500h.01',
    snippets: [{ name: t('Período'), text: t('  Novo período : Evento') }],
    template: t('timeline\n  Janeiro : Ideia\n  Fevereiro : Desenho : Protótipo\n  Março : Lançamento'),
  },
]

const OTHER_KIND: DiagramKind = {
  id: 'other',
  name: t('Outro tipo'),
  hint: '',
  icon: 'M4 4h16v16H4z',
  header: /^$/,
  template: '',
}

export const kindById = (id: KindId) => KINDS.find((kind) => kind.id === id) ?? OTHER_KIND

/** a linha em que o diagrama começa, depois das configurações e dos comentários */
export function headerLineOf(lines: string[]) {
  let line = 0
  if (lines[0]?.trim() === '---') line = lines.findIndex((text, i) => i > 0 && text.trim() === '---') + 1
  while (line < lines.length && (!lines[line].trim() || /^\s*%%/.test(lines[line]))) line++
  return line
}

export function kindOf(source: string): KindId {
  const lines = source.split('\n')
  const header = (lines[headerLineOf(lines)] || '').trim()
  return KINDS.find((kind) => kind.header.test(header))?.id ?? 'other'
}

export const kindNameOf = (source: string) => kindById(kindOf(source)).name

/** o tipo do diagrama ou, no C4, o nível que ele mostra */
export function levelNameOf(source: string) {
  const lines = source.split('\n')
  const header = (lines[headerLineOf(lines)] || '').trim()
  return C4_LEVELS.find((level) => header.startsWith(level.header))?.name ?? kindNameOf(source)
}
