// O que se pode escolher para as ligações, os grupos e as posições. Os ícones são desenhados num quadro de 24 por 20.
import { t } from '@/config/i18n'
import type { EdgeItem } from '@/modules/mermaid'
import type { EdgeAnimation, PositionMode } from '../types/diagram-editor.types'

interface Option<T> {
  value: T
  name: string
  icon: string
}

/** a primeira cor é a do tema */
export const COLORS: { name: string; fill: string | null; stroke: string | null }[] = [
  { name: t('Padrão'), fill: null, stroke: null },
  { name: t('Azul'), fill: '#DCE9FB', stroke: '#5B93E0' },
  { name: t('Verde'), fill: '#D6F1E6', stroke: '#3FA583' },
  { name: t('Âmbar'), fill: '#FDEBCB', stroke: '#DB9A2E' },
  { name: t('Rosa'), fill: '#FBDCE4', stroke: '#D9668A' },
  { name: t('Violeta'), fill: '#E8DDFA', stroke: '#9A74DB' },
  { name: t('Cinza'), fill: '#E6E8EC', stroke: '#8A919E' },
]

type LineStyle = NonNullable<EdgeItem['line']>

export const LINES: (Option<LineStyle> & { fullName: string })[] = [
  { value: 'solid', name: t('Contínua'), fullName: t('Linha contínua'), icon: 'M2 10h20' },
  { value: 'dotted', name: t('Tracejada'), fullName: t('Linha tracejada'), icon: 'M2 10h4M10 10h4M18 10h4' },
  { value: 'thick', name: t('Grossa'), fullName: t('Linha grossa'), icon: 'M2 9h20M2 10h20M2 11h20' },
  {
    value: 'hidden',
    name: t('Invisível'),
    fullName: t('Linha invisível'),
    icon: 'M2 10h.01M7 10h.01M12 10h.01M17 10h.01M22 10h.01',
  },
]

export const CURVES: Option<string | null>[] = [
  { value: null, name: t('Curva suave'), icon: 'M2 15c10 0 10-10 20-10' },
  { value: 'linear', name: t('Reta'), icon: 'M2 15L22 5' },
  { value: 'step', name: t('Em degraus'), icon: 'M2 15h10V5h10' },
  { value: 'rounded', name: t('Cantos redondos'), icon: 'M2 15h7a3 3 0 0 0 3-3V8a3 3 0 0 1 3-3h7' },
]

/** quantos traços a ligação tem no código, e com isso quanto ela afasta os objetos */
export const LENGTHS: Option<number>[] = [
  { value: 1, name: t('Curta'), icon: 'M7 10h10' },
  { value: 2, name: t('Média'), icon: 'M4.5 10h15' },
  { value: 3, name: t('Longa'), icon: 'M2 10h20' },
]

export const ANIMATIONS: Option<EdgeAnimation | null>[] = [
  { value: null, name: t('Parada'), icon: 'M2 10h20' },
  { value: 'slow', name: t('Lenta'), icon: 'M2 10h5M10 10h5M18 10h4' },
  { value: 'fast', name: t('Rápida'), icon: 'M2 10h3M7.5 10h3M13 10h3M18.5 10h3' },
  { value: 'step', name: t('Passo a passo'), icon: 'M2 10h20M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0z' },
]

export const DIRECTIONS: Option<string | null>[] = [
  {
    value: null,
    name: t('Igual ao diagrama'),
    icon: 'M4 10h16M7.5 6.5L4 10l3.5 3.5M16.5 6.5L20 10l-3.5 3.5',
  },
  { value: 'LR', name: t('Para a direita'), icon: 'M4 10h15M14 5.5l5 4.5-5 4.5' },
  { value: 'TB', name: t('Para baixo'), icon: 'M12 3v14M7.5 12.5L12 17l4.5-4.5' },
  { value: 'RL', name: t('Para a esquerda'), icon: 'M20 10H5M10 5.5L5 10l5 4.5' },
  { value: 'BT', name: t('Para cima'), icon: 'M12 17V3M7.5 7.5L12 3l4.5 4.5' },
]

export const ENDS: (Omit<Option<never>, 'value'> & { start: string; end: string })[] = [
  { start: '', end: '>', name: t('Seta no fim'), icon: 'M2 10h19M16 5.5l5 4.5-5 4.5' },
  { start: '', end: '', name: t('Sem seta'), icon: 'M2 10h20' },
  {
    start: '<',
    end: '>',
    name: t('Seta nos dois lados'),
    icon: 'M3 10h18M16.5 5.5l4.5 4.5-4.5 4.5M7.5 5.5L3 10l4.5 4.5',
  },
  { start: '', end: 'o', name: t('Círculo no fim'), icon: 'M2 10h13M22 10a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0z' },
  {
    start: 'o',
    end: 'o',
    name: t('Círculo nos dois lados'),
    icon: 'M8.5 10h7M22 10a3.25 3.25 0 1 1-6.5 0 3.25 3.25 0 0 1 6.5 0zM8.5 10A3.25 3.25 0 1 1 2 10a3.25 3.25 0 0 1 6.5 0z',
  },
  { start: '', end: 'x', name: t('X no fim'), icon: 'M2 10h16M15 6.5l6 7M21 6.5l-6 7' },
  {
    start: 'x',
    end: 'x',
    name: t('X nos dois lados'),
    icon: 'M6 10h12M3 6.5l6 7M9 6.5l-6 7M15 6.5l6 7M21 6.5l-6 7',
  },
]

/** diagrama de classes */
export const RELATIONS: Option<string>[] = [
  { value: '<|--', name: t('Herança'), icon: 'M22 10H9M9 5L2 10l7 5z' },
  { value: '<|..', name: t('Realização'), icon: 'M22 10h-3M15 10h-3M9 5L2 10l7 5z' },
  { value: '*--', name: t('Composição'), icon: 'M22 10H12M2 10l5-3.5 5 3.5-5 3.5zM4 10h6M6 9h2M6 11h2' },
  { value: 'o--', name: t('Agregação'), icon: 'M22 10H12M2 10l5-3.5 5 3.5-5 3.5z' },
  { value: '-->', name: t('Associação'), icon: 'M2 10h19M16 5.5l5 4.5-5 4.5' },
  { value: '..>', name: t('Dependência'), icon: 'M2 10h3M9 10h3M16 5.5l5 4.5-5 4.5' },
  { value: '--', name: t('Ligação simples'), icon: 'M2 10h20' },
]

const mirrored = (operator: string) =>
  [...operator]
    .reverse()
    .map((sign) => ({ '<': '>', '>': '<' })[sign] ?? sign)
    .join('')

/** a mesma relação pode estar escrita de trás para a frente */
export const isRelation = (operator = '', value: string) => operator === value || mirrored(operator) === value

/** entidades: quantos de cada lado, com o sinal do começo e o do fim da ligação */
export const CARDINALITIES: { from: string; to: string; name: string; icon: string }[] = [
  { from: '||', to: '||', name: t('Exatamente um'), icon: 'M2 10h20M15 5v10M18.5 5v10' },
  {
    from: '|o',
    to: 'o|',
    name: t('Zero ou um'),
    icon: 'M2 10h8.5M16.5 10H22M19 5v10M16.5 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  },
  { from: '}|', to: '|{', name: t('Um ou mais'), icon: 'M2 10h20M12 5v10M15 10l7-5M15 10l7 5' },
  {
    from: '}o',
    to: 'o{',
    name: t('Zero ou mais'),
    icon: 'M2 10h6M14 10h8M14 10l8-5M14 10l8 5M14 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  },
]

/** diagrama de sequência */
export const MESSAGES: Option<string>[] = [
  { value: '->>', name: t('Chamada'), icon: 'M2 10h19M16 6l5 4-5 4z' },
  { value: '-->>', name: t('Resposta'), icon: 'M2 10h3M8.5 10h3M16 6l5 4-5 4z' },
  { value: '-)', name: t('Sem esperar'), icon: 'M2 10h19M16 5l5 5-5 5' },
  { value: '-x', name: t('Falha'), icon: 'M2 10h16M15 6.5l6 7M21 6.5l-6 7' },
]

/** C4 */
export const C4_RELATIONS: Option<string>[] = [
  { value: 'Rel', name: t('Um sentido'), icon: 'M2 10h19M16 5.5l5 4.5-5 4.5' },
  {
    value: 'BiRel',
    name: t('Dois sentidos'),
    icon: 'M3 10h18M16.5 5.5l4.5 4.5-4.5 4.5M7.5 5.5L3 10l4.5 4.5',
  },
]

export const C4_BOUNDARIES: Option<string>[] = [
  {
    value: 'Enterprise_Boundary',
    name: t('Empresa'),
    icon: 'M3 17V3h10v14M13 8h8v9M6.500 6.500h3M6.500 10h3M6.500 13.500h3M16 11.500h2M2 17h20',
  },
  { value: 'System_Boundary', name: t('Sistema'), icon: 'M2 4h20v12H2z' },
  { value: 'Container_Boundary', name: t('Contêiner'), icon: 'M2 3h20v14H2zM2 7h20M4.500 5h.01M7 5h.01' },
  {
    value: 'Deployment_Node',
    name: t('Máquina ou ambiente'),
    icon: 'M3 3h18v6H3zM3 11h18v6H3zM6 6h.01M6 14h.01M10 6h7M10 14h7',
  },
  {
    value: 'Boundary',
    name: t('Outro tipo'),
    icon: 'M2 4h3M8 4h3M14 4h3M20 4h2v2M22 9v3M22 15v1h-2M17 16h-3M11 16H8M5 16H2v-2M2 11V8',
  },
]

/** estes ícones são desenhados num quadro de 20 por 20 */
export const POSITION_MODES: Record<PositionMode, { name: string; description: string; icon: string }> = {
  auto: {
    name: t('Automática'),
    description: t('O Mermaid organiza tudo. Fica igual em qualquer leitor.'),
    icon: 'M3 4h5v4H3zM12 4h5v4h-5zM7.5 13h5v4h-5zM5.5 8v2.5h9V8M10 10.5V13',
  },
  grid: {
    name: t('Grade'),
    description: t(
      'Você escolhe a linha e a coluna de cada objeto. Vale em qualquer leitor com Mermaid 12.3 ou mais novo. Nos mais antigos, o diagrama se organiza sozinho.',
    ),
    icon: 'M3 3.5h14v13H3zM3 8h14M3 12.2h14M7.7 3.5v13M12.4 3.5v13',
  },
  free: {
    name: t('Livre'),
    description: t(
      'Você solta o objeto em qualquer ponto. Só este app mantém a posição. No GitHub e em outros leitores, o diagrama se organiza sozinho.',
    ),
    icon: 'M10 2.5v15M2.5 10h15M7.8 4.7L10 2.5l2.2 2.2M7.8 15.3l2.2 2.2 2.2-2.2M4.7 7.8L2.5 10l2.2 2.2M15.3 7.8l2.2 2.2-2.2 2.2',
  },
}

export const swatchOf = (fill: string | null | undefined) => ({
  fill: fill || 'var(--soft)',
  ring: fill ? (COLORS.find((color) => color.fill === fill)?.stroke ?? '#0003') : 'var(--act)',
})
