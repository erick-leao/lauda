// O caderno de exemplo, no idioma do app. Serve para experimentar: nada dele é salvo.
import { language, t } from '@/config/i18n'
import { isMac, shortcutLabel } from '@/config/platform'
import tram from '@/assets/example/tram-28.svg?url'
import type { TextDocument } from '../types/workspace.types'

const files = import.meta.glob<string>('@/assets/example/**/*.md', { query: '?raw', import: 'default', eager: true })

/** no Mac os atalhos citados nos textos são outros */
const withMacShortcuts = (content: string) =>
  content.replace(/Ctrl K/g, shortcutLabel('K')).replace(/<kbd>Ctrl</g, '<kbd>⌘<')

function documentsOf(folder: string): TextDocument[] {
  const prefix = `/src/assets/example/${folder}/`
  return Object.entries(files)
    .filter(([file]) => file.startsWith(prefix))
    .map(([file, text]) => {
      const content = text.replace(/\r\n/g, '\n')
      return { path: file.slice(prefix.length).normalize('NFC'), content: isMac ? withMacShortcuts(content) : content }
    })
    .sort((a, b) => a.path.localeCompare(b.path, 'pt-BR', { numeric: true }))
}

const inLanguage = documentsOf(language)

export const example = {
  name: t('Caderno'),
  documents: inLanguage.length ? inLanguage : documentsOf('en'),
  firstPath: t('Viagens/Viagem a Lisboa.md'),
  images: { [t('Viagens/imagens/eletrico-28.svg')]: tram },
  /** os que aparecem na tela inicial, quando não há recentes */
  highlights: [
    t('Viagens/Roteiro/Dia 2.md'),
    t('Notas/Lista de leitura.md'),
    t('Notas/Mais do Markdown.md'),
    t('Início§documento') + '.md',
  ],
}
