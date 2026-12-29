import type { DocumentLink } from '@/modules/markdown'
import { folderOf, joinPath, nameOf } from '@/utils/path'
import { decodeUrl } from '@/utils/url'
import type { ResolvedLink, TextDocument } from '../types/workspace.types'
import { displayName, type FolderPages } from './folder-pages'

/** acha o documento de um link escrito em outro; null se ele ainda não existe */
export type LinkResolver = (link: DocumentLink, from: string) => ResolvedLink | null

/** prepara a busca uma vez: numa pasta grande são muitos links para os mesmos documentos */
export function linkResolver(documents: TextDocument[], pages: FolderPages): LinkResolver {
  const byPath = new Map<string, string>()
  const byName = new Map<string, string>()
  const byDisplayName = new Map<string, string>()
  // com nomes repetidos vale o primeiro da lista
  const addTo = (map: Map<string, string>, key: string, path: string) => {
    if (!map.has(key)) map.set(key, path)
  }
  for (const { path } of documents) {
    addTo(byPath, path.toLowerCase(), path)
    addTo(byName, nameOf(path).toLowerCase(), path)
    addTo(byDisplayName, displayName(pages, path).toLowerCase(), path)
  }
  const byFolder = new Map<string, string>()
  for (const [folder, page] of pages.pageOf) if (page) byFolder.set(folder.toLowerCase(), page)

  return (link, from) => {
    if (link.wiki) {
      const [name, anchor] = link.wiki.split('#')
      const wanted = name.trim().toLowerCase()
      const path = byName.get(wanted) ?? byDisplayName.get(wanted)
      return path === undefined ? null : { path, anchor }
    }
    const [url, hash] = (link.url || '').split('#')
    const anchor = hash && decodeUrl(hash)
    if (!url) return { path: from, anchor }

    const wanted = joinPath(folderOf(from), decodeUrl(url)).toLowerCase()
    // link para a pasta abre a página dela
    const path = byPath.get(wanted) ?? byPath.get(wanted + '.md') ?? byFolder.get(wanted)
    return path === undefined ? null : { path, anchor }
  }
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
