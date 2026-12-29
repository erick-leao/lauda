import { t } from '@/config/i18n'
import { shortcutLabel } from '@/config/platform'
import type { Tool } from '../types/editor.types'

export interface ToolbarItem {
  tool: Tool
  label: string
  /** o botão mostra um texto ou um ícone */
  text?: string
  icon?: string
}

export const TOOLBAR_ITEMS: ToolbarItem[] = [
  { tool: 'h1', label: t('Título 1'), text: t('T1') },
  { tool: 'h2', label: t('Título 2'), text: t('T2') },
  { tool: 'h3', label: t('Título 3'), text: t('T3') },
  {
    tool: 'bold',
    label: t('Negrito ({0})', shortcutLabel('B')),
    icon: 'M6 4h5a3 3 0 0 1 0 6H6zM6 10h6a3 3 0 0 1 0 6H6z',
  },
  { tool: 'italic', label: t('Itálico ({0})', shortcutLabel('I')), icon: 'M9 4h5M6 16h5M12 4L8 16' },
  {
    tool: 'strike',
    label: t('Riscado'),
    icon: 'M4 10h12M13.5 6.5C13 5 11.7 4 10 4 8 4 6.5 5 6.5 7c0 1 .5 1.8 1.3 2.3M6.3 13c.4 1.8 1.8 3 3.7 3 2.2 0 3.8-1.2 3.8-3.2',
  },
  { tool: 'code', label: t('Código'), icon: 'M7 6l-4 4 4 4M13 6l4 4-4 4' },
  {
    tool: 'link',
    label: t('Link'),
    icon: 'M8.5 11.5a3 3 0 0 0 4.3 0l3-3a3 3 0 0 0-4.3-4.3L10.5 5.2M11.5 8.5a3 3 0 0 0-4.3 0l-3 3a3 3 0 0 0 4.3 4.3l1-1',
  },
  { tool: 'bullets', label: t('Lista'), icon: 'M8 5.5h9M8 10h9M8 14.5h9M4 5.5h.01M4 10h.01M4 14.5h.01' },
  {
    tool: 'numbers',
    label: t('Lista numerada'),
    icon: 'M9 5.5h8M9 10h8M9 14.5h8M3.5 4.5L5 3.8V8M3.5 12.5c.3-1 2-1 2 .1 0 1-2 1.6-2 2.9h2.2',
  },
  { tool: 'tasks', label: t('Tarefas'), icon: 'M4 4h12v12H4zM7 10l2.2 2.2L13 8' },
  {
    tool: 'quote',
    label: t('Citação'),
    icon: 'M8.5 6C6 6.5 4.5 8 4.5 11v2.5h4V10H6.3M16 6c-2.5.5-4 2-4 5v2.5h4V10h-2.2',
  },
  { tool: 'table', label: t('Tabela'), icon: 'M3.5 4.5h13v11h-13zM3.5 8.5h13M3.5 12h13M9 4.5v11' },
  {
    tool: 'image',
    label: t('Imagem'),
    icon: 'M3.5 4.5h13v11h-13zM3.5 13l3.7-3.7 3 3 2-2 4.3 4.3M12.8 7.7h.01',
  },
  {
    tool: 'diagram',
    label: t('Diagrama Mermaid'),
    icon: 'M7.5 3.5h5v4h-5zM3 12.5h5v4H3zM12 12.5h5v4h-5zM10 7.5V10M5.5 12.5V10h9v2.5',
  },
  {
    tool: 'more',
    label: t('Mais opções'),
    icon: 'M5.3 10a.8.8 0 1 1-1.6 0 .8.8 0 0 1 1.6 0zM10.8 10a.8.8 0 1 1-1.6 0 .8.8 0 0 1 1.6 0zM16.3 10a.8.8 0 1 1-1.6 0 .8.8 0 0 1 1.6 0z',
  },
]
