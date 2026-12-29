// Mudar um item da lista de nome ou de lugar. Um item pode ser mais de um arquivo: o documento e a pasta com o nome dele.
import { folderOf, foldersAbove, joinPath, nameOf } from '@/utils/path'
import type { Move, TextDocument } from '../types/workspace.types'
import type { FileRow } from './file-tree'

/** o que dá para saber da pasta aberta sem voltar ao disco */
export interface FolderContents {
  documents: TextDocument[]
  emptyFolders: string[]
  images: string[]
}

/** um item da lista: um documento ou uma pasta */
export type Item = Pick<FileRow, 'type' | 'path' | 'name' | 'opens'>

export const isInside = (path: string, folder: string) => path.startsWith(folder + '/')

const extensionOf = (path: string) => path.match(/\.(md|markdown)$/i)?.[0] ?? '.md'

const pathsOf = ({ documents, emptyFolders, images }: FolderContents) => [
  ...documents.map(({ path }) => path),
  ...emptyFolders.map((folder) => folder + '/'),
  ...images,
]

const folderExists = (folder: string, contents: FolderContents) =>
  pathsOf(contents).some((path) => isInside(path, folder))

/** o arquivo e a pasta que formam o item */
export function pathsOfItem(item: Item, contents: FolderContents): string[] {
  if (item.type === 'folder') return [item.path]
  return [item.opens!, ...(folderExists(item.path, contents) ? [item.path] : [])]
}

/** os documentos do item: ele mesmo e os que estão dentro */
export const documentsOfItem = (item: Item, { documents }: FolderContents) =>
  documents.filter(({ path }) => path === item.opens || isInside(path, item.path))

/** já há um item com este nome na pasta; na lista, um documento e uma pasta de mesmo nome são um só */
function isTaken(folder: string, name: string, item: Item, contents: FolderContents) {
  const own = item.path.toLowerCase()
  const wanted = joinPath(folder, name).toLowerCase()
  if (wanted === own) return false
  return pathsOf(contents).some((path) => {
    const lower = path.toLowerCase()
    return isInside(lower, wanted) || (/\.(md|markdown)$/.test(lower) && lower.replace(/\.\w+$/, '') === wanted)
  })
}

/** o item pode ir para esta pasta: ela não é a dele, nem está dentro dele */
export const canMoveTo = (item: Item, folder: string) =>
  folder !== folderOf(item.path) && folder !== item.path && !isInside(folder, item.path)

export interface MovePlan {
  /** o caminho do item depois da mudança, como a lista o conhece */
  path: string
  /** o que muda no disco, na ordem */
  moves: Move[]
}

/** o que é preciso para o item ganhar outro nome ou outra pasta; null se o lugar já tem um com esse nome */
export function planMove(
  item: Item,
  to: { folder?: string; name?: string },
  contents: FolderContents,
): MovePlan | null {
  const { folder = folderOf(item.path), name = item.name } = to
  const target = joinPath(folder, name)
  if (target === item.path) return { path: target, moves: [] }
  if (isTaken(folder, name, item, contents)) return null

  if (item.type === 'document') {
    const placeOf = (path: string) => (path === item.opens ? target + extensionOf(path) : target)
    return { path: target, moves: pathsOfItem(item, contents).map((from) => ({ from, to: placeOf(from) })) }
  }

  const moves: Move[] = [{ from: item.path, to: target }]
  // a página com o nome da pasta continua a ser a página dela
  const page = item.opens && isInside(item.opens, item.path) ? item.opens : null
  if (page && name !== item.name && nameOf(page).toLowerCase() === item.name.toLowerCase()) {
    const inside = (file: string) => joinPath(target, file)
    const [before, after] = [page.slice(item.path.length + 1), name + extensionOf(page)]
    const isFree = !contents.documents.some(
      ({ path }) => path !== page && path.toLowerCase() === joinPath(item.path, after).toLowerCase(),
    )
    if (isFree) moves.push({ from: inside(before), to: inside(after) })
  }
  return { path: target, moves }
}

/** onde um caminho foi parar depois das mudanças, feitas em ordem */
export const movedPath = (path: string, moves: Move[]) =>
  moves.reduce(
    (current, { from, to }) =>
      current === from || isInside(current, from) ? to + current.slice(from.length) : current,
    path,
  )

/** o caminho de volta */
export const reversed = (moves: Move[]): Move[] => moves.map(({ from, to }) => ({ from: to, to: from })).reverse()

/** as pastas vazias depois das mudanças; uma pasta que perdeu o último documento continua na lista */
export function emptyFoldersAfter(emptyFolders: string[], documents: TextDocument[], leftBehind: string[]): string[] {
  const isEmpty = (folder: string) => !documents.some(({ path }) => isInside(path, folder))
  const candidates = [...emptyFolders, ...leftBehind.flatMap((path) => foldersAbove(path).slice(0, 1))]
  return [...new Set(candidates)].filter(isEmpty)
}
