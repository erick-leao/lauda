// Quando um arquivo muda de nome ou de lugar, os links que levavam a ele, e os que saem dele, continuam valendo.
import { rewriteLinks } from '@/modules/markdown'
import { folderOf, nameOf, relativeUrl, withoutExtension } from '@/utils/path'
import { decodeUrl, escapeParens } from '@/utils/url'
import type { Move, TextDocument } from '../types/workspace.types'
import { sortDocuments } from './documents'
import { displayName, findFolderPages } from './folder-pages'
import { linkResolver } from './links'
import { movedPath } from './moves'

const hasExtension = (path: string) => /\.(md|markdown)$/i.test(path)
/** como joinPath, mas guarda os ".." que saem da pasta aberta */
function pathFrom(folder: string, path: string) {
  const out = path[0] === '/' ? [] : folder.split('/').filter(Boolean)
  for (const part of path.split('/')) {
    if (part === '..' && out.length && out.at(-1) !== '..') out.pop()
    else if (part && part !== '.') out.push(part)
  }
  return out.join('/')
}

/** o endereço novo escrito do jeito do antigo: com ou sem "./" e "/", com ou sem acentos codificados */
function inStyleOf(url: string, folder: string, path: string) {
  let next = url[0] === '/' ? '/' + relativeUrl('', path) : relativeUrl(folder, path)
  if (/[^\x00-\x7f]/.test(url)) next = next.replace(/(?:%[89a-f][\da-f])+/gi, decodeUrl)
  if (url.startsWith('./') && !next.startsWith('../')) next = './' + next
  if (url.endsWith('/') && !next.endsWith('/')) next += '/'
  return escapeParens(next || './')
}

/** devolve como fica o texto de cada documento; `path` é o caminho de antes */
export function relinker(documents: TextDocument[], moves: Move[]): (path: string, content: string) => string {
  const moved = (path: string) => movedPath(path, moves)
  const resolveBefore = linkResolver(documents, findFolderPages(documents))
  const after = sortDocuments(documents.map((document) => ({ ...document, path: moved(document.path) })))
  const pagesAfter = findFolderPages(after)
  const resolveAfter = linkResolver(after, pagesAfter)
  const known = new Map(documents.map(({ path }) => [path.toLowerCase(), path]))

  /** o caminho que o endereço diz, com as maiúsculas do arquivo de verdade */
  function targetOf(url: string, from: string) {
    const written = pathFrom(folderOf(from), decodeUrl(url))
    const exact = known.get(written.toLowerCase())
    if (exact) return exact
    const document = hasExtension(written) ? undefined : known.get(written.toLowerCase() + '.md')
    return document ? withoutExtension(document) : written
  }

  /** o mesmo lugar depois das mudanças; sem .md, o documento e a pasta dele andam juntos */
  function movedTarget(target: string) {
    const document = hasExtension(target) ? undefined : known.get(target.toLowerCase() + '.md')
    return document ? withoutExtension(moved(document)) : moved(target)
  }

  return (path, content) => {
    const newPath = moved(path)
    const [folder, newFolder] = [folderOf(path), folderOf(newPath)]

    const updateUrl = (address: string) => {
      const [url] = address.split(/[?#]/)
      // um site, ou um título deste mesmo documento
      if (!url || /^([a-z][a-z\d+.-]*:|\/\/)/i.test(url)) return address
      const target = targetOf(url, path)
      const newTarget = movedTarget(target)
      const isSame =
        url[0] === '/' ? target === newTarget : relativeUrl(folder, target) === relativeUrl(newFolder, newTarget)
      return isSame ? address : inStyleOf(url, newFolder, newTarget) + address.slice(url.length)
    }

    const updateWiki = (name: string, label?: string) => {
      const found = resolveBefore({ wiki: name }, path)
      if (!found) return null
      const target = moved(found.path)
      const leadsTo = (wiki: string) => resolveAfter({ wiki }, newPath)?.path === target
      if (leadsTo(name)) return null
      const anchor = name.includes('#') ? name.slice(name.indexOf('#')) : ''
      const next = [displayName(pagesAfter, target), nameOf(target)].find(leadsTo)
      if (next && !/[[\]|]/.test(next)) return `[[${next}${anchor}${label ? '|' + label : ''}]]`
      // outro documento tem o mesmo nome: só o endereço diz qual é
      const text = label ?? displayName(pagesAfter, target).replace(/[[\]]/g, '')
      return `[${text}](${escapeParens(relativeUrl(newFolder, target))}${anchor.replace(/\s/g, '%20')})`
    }

    return rewriteLinks(content, { url: updateUrl, wiki: updateWiki })
  }
}
