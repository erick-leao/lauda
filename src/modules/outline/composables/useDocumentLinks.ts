import { computed } from 'vue'
import { t } from '@/config/i18n'
import { documentLinksOf, type DocumentLink } from '@/modules/markdown'
import { useDocumentsStore, useFollowLink, type TextDocument } from '@/modules/workspace'
import { nameOf } from '@/utils/path'
import { decodeUrl } from '@/utils/url'

export interface LinkItem {
  key: string
  name: string
  isMissing?: boolean
  open: () => void
}

/** os links de cada documento; o objeto muda quando o texto muda, então não é preciso guardar mais nada */
const cache = new WeakMap<TextDocument, DocumentLink[]>()

function linksOf(document: TextDocument) {
  let links = cache.get(document)
  if (!links) cache.set(document, (links = documentLinksOf(document.content)))
  return links
}

/** para onde o documento aberto leva, e quem leva até ele */
export function useDocumentLinks() {
  const documents = useDocumentsStore()
  const follow = useFollowLink()

  function itemFor(link: DocumentLink): LinkItem | null {
    const found = documents.resolve(link)
    if (found?.path === documents.path) return null
    if (found)
      return {
        key: found.path,
        name: documents.nameOf(found.path),
        open: () => documents.open(found.path, { anchor: found.anchor }),
      }
    const target = (link.wiki || link.url)!
    if (documents.opensInVsCode(link))
      return { key: target, name: nameOf(decodeUrl(target.split('#')[0])), open: () => follow(link) }
    return {
      key: 'x' + target,
      name: t('{0} (não existe)', nameOf(decodeUrl(target))),
      isMissing: true,
      open: () => follow(link),
    }
  }

  const outgoing = computed(() => {
    const current = documents.documents.find((document) => document.path === documents.path)
    const items = new Map<string, LinkItem>()
    for (const link of current ? linksOf(current) : []) {
      const item = itemFor(link)
      if (item && !items.has(item.key)) items.set(item.key, item)
    }
    return [...items.values()]
  })

  const incoming = computed(() =>
    documents.documents
      .filter(
        (document) =>
          document.path !== documents.path &&
          linksOf(document).some((link) => documents.resolve(link, document.path)?.path === documents.path),
      )
      .map(({ path }): LinkItem => ({
        key: path,
        name: documents.nameOf(path),
        open: () => documents.open(path),
      })),
  )

  return { outgoing, incoming }
}
