// Caminhos de documentos: sempre com "/", a partir da pasta aberta.
import { decodeUrl } from './url'

export const withoutExtension = (path: string) => path.replace(/\.(md|markdown)$/i, '')

export const nameOf = (path: string) => withoutExtension(path.split('/').pop()!)

export const folderOf = (path: string) => path.split('/').slice(0, -1).join('/')

/** o título que um documento novo recebe: um index leva o nome da pasta */
export const titleOf = (path: string) =>
  /^index$/i.test(nameOf(path)) && folderOf(path) ? folderOf(path).split('/').pop()! : nameOf(path)

/** todas as pastas acima de um caminho, da mais próxima para a mais distante */
export function foldersAbove(path: string): string[] {
  const out = []
  for (let folder = folderOf(path); folder; folder = folderOf(folder)) out.push(folder)
  return out
}

export const breadcrumb = (path: string) => path.split('/').join(' / ')

export function joinPath(folder: string, path: string) {
  const out = path[0] === '/' ? [] : folder.split('/').filter(Boolean)
  for (const part of path.split('/')) {
    if (part === '..') out.pop()
    else if (part && part !== '.') out.push(part)
  }
  return out.join('/')
}

/** o endereço de um documento visto de uma pasta, pronto para ir num link */
export function relativeUrl(folder: string, path: string) {
  const from = folder.split('/').filter(Boolean)
  const to = path.split('/')
  while (from.length && to.length > 1 && from[0] === to[0]) {
    from.shift()
    to.shift()
  }
  // encodeURI deixa passar "#" e "?", que cortariam o endereço no meio do nome
  return encodeURI('../'.repeat(from.length) + to.join('/')).replace(/[#?]/g, encodeURIComponent)
}

export const resolveUrl = (folder: string, url: string) => joinPath(folder, decodeUrl(url))
