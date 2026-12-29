// A página de uma pasta: pasta.md ao lado dela, ou index.md ou pasta.md dentro.
// A de dentro some da lista e abre pelo nome da pasta.
import { folderOf, nameOf } from '@/utils/path'
import type { TextDocument } from '../types/workspace.types'

export interface FolderPages {
  /** a página de cada pasta, ou null se ela não tem */
  pageOf: Map<string, string | null>
  /** a pasta de que um documento é a página, quando ele fica dentro dela */
  folderOf: Map<string, string>
}

const withoutExtension = (path: string) => path.replace(/\.(md|markdown)$/i, '')

export function findFolderPages(documents: TextDocument[]): FolderPages {
  const beside = new Map(documents.map(({ path }) => [withoutExtension(path), path]))
  const inside = new Map(documents.map(({ path }) => [withoutExtension(path).toLowerCase(), path]))
  const pages: FolderPages = { pageOf: new Map(), folderOf: new Map() }
  for (const { path } of documents) {
    for (let folder = folderOf(path); folder && !pages.pageOf.has(folder); folder = folderOf(folder)) {
      const name = folder.split('/').pop()
      const page =
        beside.get(folder) ??
        inside.get(`${folder}/index`.toLowerCase()) ??
        inside.get(`${folder}/${name}`.toLowerCase()) ??
        null
      pages.pageOf.set(folder, page)
      if (page && !beside.has(folder)) pages.folderOf.set(page, folder)
    }
  }
  return pages
}

/** o nome que a pessoa vê: a página de uma pasta leva o nome da pasta */
export const displayName = (pages: FolderPages, path: string) =>
  pages.folderOf.get(path)?.split('/').pop() ?? nameOf(path)

/** a pasta em que o documento aparece na lista */
export const displayFolder = (pages: FolderPages, path: string) => folderOf(pages.folderOf.get(path) || path)
