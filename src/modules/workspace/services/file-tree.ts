// A lista lateral: uma linha por documento e por pasta. Um documento e a pasta com o mesmo nome dele são uma linha só.
import { folderOf, nameOf } from '@/utils/path'
import type { ItemKind, NewItem, TextDocument } from '../types/workspace.types'
import type { FolderPages } from './folder-pages'

export interface FileRow {
  type: ItemKind
  /** o caminho sem .md; é também a pasta que guarda o que se cria dentro */
  path: string
  name: string
  depth: number
  isCurrent: boolean
  /** tem uma seta para mostrar e esconder o que há dentro */
  isCollapsible: boolean
  isCollapsed: boolean
  /** o documento que o nome abre; sem ele, o nome só recolhe a pasta */
  opens?: string
}

export interface InputRow {
  type: 'input'
  kind: ItemKind
  depth: number
}

export type TreeRow = FileRow | InputRow

interface Branch {
  folders: Record<string, Branch>
  documents: string[]
}

export interface TreeSource {
  documents: TextDocument[]
  pages: FolderPages
  emptyFolders: string[]
  closedFolders: Record<string, boolean>
  currentPath: string
  creating: NewItem | null
}

const isEmpty = ({ documents, folders }: Branch) => !documents.length && !Object.keys(folders).length

function buildTree({ documents, pages, emptyFolders, creating }: TreeSource): Branch {
  const root: Branch = { folders: {}, documents: [] }
  const branchAt = (folder: string) => {
    let branch = root
    for (const name of folder.split('/').filter(Boolean))
      branch = branch.folders[name] ??= { folders: {}, documents: [] }
    return branch
  }
  for (const { path } of documents) {
    const branch = branchAt(folderOf(path))
    if (!pages.folderOf.has(path)) branch.documents.push(path)
  }
  emptyFolders.forEach(branchAt)
  if (creating) branchAt(creating.folder)
  return root
}

export function buildRows(source: TreeSource): TreeRow[] {
  const { pages, closedFolders, currentPath, creating } = source
  const rows: TreeRow[] = []

  const walk = (branch: Branch, folder: string, depth: number) => {
    const inFolder = (name: string) => (folder ? `${folder}/${name}` : name)
    const creatingHere = creating?.folder === folder ? creating.kind : null
    const shown = new Set<string>()

    for (const documentPath of branch.documents) {
      const name = nameOf(documentPath)
      const path = inFolder(name)
      // a pasta de um documento, se não tem nada, não precisa de seta
      const own = shown.has(name) ? undefined : branch.folders[name]
      const children = own && (!isEmpty(own) || creating?.folder === path) ? own : undefined
      const isCollapsed = !!closedFolders[path]
      shown.add(name)
      rows.push({
        type: 'document',
        path,
        name,
        depth,
        isCurrent: documentPath === currentPath,
        isCollapsible: !!children,
        isCollapsed,
        opens: documentPath,
      })
      if (children && !isCollapsed) walk(children, path, depth + 1)
    }
    if (creatingHere === 'document') rows.push({ type: 'input', kind: 'document', depth })

    for (const [name, children] of Object.entries(branch.folders)) {
      if (shown.has(name)) continue
      const path = inFolder(name)
      const page = pages.pageOf.get(path) ?? undefined
      // uma pasta que só tem a própria página parece um documento
      const isOnlyPage = !!page && isEmpty(children) && creating?.folder !== path
      const isCollapsed = !isOnlyPage && !!closedFolders[path]
      rows.push({
        type: 'folder',
        path,
        name,
        depth,
        isCurrent: page === currentPath,
        isCollapsible: !isOnlyPage,
        isCollapsed,
        opens: page,
      })
      if (!isCollapsed) walk(children, path, depth + 1)
    }
    if (creatingHere === 'folder') rows.push({ type: 'input', kind: 'folder', depth })
  }
  walk(buildTree(source), '', 0)
  return rows
}
