import { locale } from '@/config/i18n'
import { folderOf } from '@/utils/path'
import type { TextDocument } from '../types/workspace.types'

export const sortDocuments = (documents: TextDocument[]) =>
  documents.sort((a, b) => a.path.localeCompare(b.path, locale, { numeric: true }))

/** o documento em que uma pasta abre: o que foi pedido, o de início ou o primeiro que não está em outra pasta */
export function startingPath(documents: TextDocument[], selected?: string) {
  const paths = documents.map((document) => document.path)
  return (
    paths.find((path) => (selected ? path === selected : /^(início|inicio|index|readme|home)\.md$/i.test(path))) ??
    paths.find((path) => !path.includes('/')) ??
    paths[0]
  )
}

const MANY = 60

/** numa pasta com muitos documentos, as de dentro começam recolhidas */
export function initiallyClosed(documents: TextDocument[]) {
  const closed: Record<string, boolean> = {}
  if (documents.length > MANY) for (const { path } of documents) if (folderOf(path)) closed[folderOf(path)] = true
  return closed
}
