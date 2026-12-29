import type { DocumentLink } from '@/modules/markdown'
import { folderOf, joinPath, nameOf } from '@/utils/path'
import { decodeUrl } from '@/utils/url'
import type { ResolvedLink, TextDocument } from '../types/workspace.types'
import { displayName, type FolderPages } from './folder-pages'

/** acha o documento de um link escrito em outro; null se ele ainda não existe */
export function resolveLink(
  link: DocumentLink,
  from: string,
  documents: TextDocument[],
  pages: FolderPages,
): ResolvedLink | null {
  const paths = documents.map((document) => document.path)
  if (link.wiki) {
    const [name, anchor] = link.wiki.split('#')
    const wanted = name.trim().toLowerCase()
    const path =
      paths.find((p) => nameOf(p).toLowerCase() === wanted) ??
      paths.find((p) => displayName(pages, p).toLowerCase() === wanted)
    return path === undefined ? null : { path, anchor }
  }
  const [url, hash] = (link.url || '').split('#')
  const anchor = hash && decodeUrl(hash)
  if (!url) return { path: from, anchor }

  const wanted = joinPath(folderOf(from), decodeUrl(url)).toLowerCase()
  const document = paths.find((p) => p.toLowerCase() === wanted || p.toLowerCase() === wanted + '.md')
  if (document !== undefined) return { path: document, anchor }
  // link para a pasta abre a página dela
  const folder = wanted.replace(/\/+$/, '')
  let page: string | null = null
  if (folder) for (const [name, path] of pages.pageOf) if (path && name.toLowerCase() === folder) page = path
  return page === null ? null : { path: page, anchor }
}

/** um link para algo que não é Markdown, como um arquivo de código */
export const isOtherFile = ({ url }: DocumentLink) =>
  !!url && /\.\w+$/.test(url.split('#')[0]) && !/\.(md|markdown)$/i.test(url.split('#')[0])

/** o documento que um link sem destino criaria */
export function pathForLink(link: DocumentLink, from: string) {
  const name = link.wiki ? link.wiki + '.md' : decodeUrl(link.url!.split('#')[0])
  const path = joinPath(folderOf(from), name)
  return /\.(md|markdown)$/i.test(path) ? path : path + '.md'
}
