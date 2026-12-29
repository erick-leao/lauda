import { t } from '@/config/i18n'
import { foldersAbove } from '@/utils/path'
import type { NewItem, TextDocument } from '../types/workspace.types'

/** o nome digitado, sem o que os sistemas não aceitam em nomes de arquivo */
export const cleanName = (typed: string) =>
  typed
    .replace(/[\\/:*?"<>|#]/g, ' ')
    .replace(/\.(md|markdown)\s*$/i, '')
    .replace(/\s+/g, ' ')
    .replace(/^[. ]+|[. ]+$/g, '')

/** o caminho do item novo; se o nome já existe, ganha um número */
export function pathForNewItem(
  { kind, folder }: NewItem,
  typedName: string,
  documents: TextDocument[],
  emptyFolders: string[],
) {
  const isFolder = kind === 'folder'
  const name = cleanName(typedName) || (isFolder ? t('Nova pasta') : t('Sem título'))
  const used = new Set(emptyFolders.map((path) => path.toLowerCase()))
  for (const { path } of documents) {
    used.add(path.toLowerCase())
    if (isFolder) for (const above of foldersAbove(path)) used.add(above.toLowerCase())
  }
  const pathWith = (suffix: string) => (folder ? folder + '/' : '') + name + suffix + (isFolder ? '' : '.md')
  let path = pathWith('')
  for (let n = 2; used.has(path.toLowerCase()); n++) path = pathWith(` ${n}`)
  return path
}
