import { t } from '@/config/i18n'

/** as linguagens do menu; qualquer outra pode ser escrita no modo Código */
export const CODE_LANGUAGES: { id: string; name: string }[] = [
  { id: '', name: t('Texto') },
  { id: 'js', name: 'JavaScript' },
  { id: 'ts', name: 'TypeScript' },
  { id: 'python', name: 'Python' },
  { id: 'html', name: 'HTML' },
  { id: 'css', name: 'CSS' },
  { id: 'json', name: 'JSON' },
  { id: 'yaml', name: 'YAML' },
  { id: 'bash', name: t('Terminal') },
  { id: 'sql', name: 'SQL' },
  { id: 'java', name: 'Java' },
  { id: 'csharp', name: 'C#' },
  { id: 'php', name: 'PHP' },
  { id: 'go', name: 'Go' },
  { id: 'rust', name: 'Rust' },
]
