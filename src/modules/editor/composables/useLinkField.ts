// O campo de link, que toma o lugar da barra de formatação e sugere os documentos da pasta.
import { computed, ref } from 'vue'
import { useDocumentsStore } from '@/modules/workspace'
import { useAppStore } from '@/stores/app.store'
import { breadcrumb, folderOf, relativeUrl } from '@/utils/path'
import { decodeUrl, escapeParens } from '@/utils/url'
import type { Formatting } from './useFormatting'

const SUGGESTIONS = 5

/** "exemplo.com" é um site; "Dia 2.md" é um documento */
const looksLikeSite = (typed: string) => /^[\w-]+(\.[\w-]+)+(\/|$)/.test(typed) && !/\.md$/i.test(typed)

const urlFrom = (typed: string) =>
  encodeURI(decodeUrl(looksLikeSite(typed) ? 'https://' + typed : typed)).replace(/[()]/g, '')

export interface LinkSuggestion {
  path: string
  name: string
  detail: string
}

export type LinkField = ReturnType<typeof useLinkField>

export function useLinkField({ insertLink }: Formatting) {
  const app = useAppStore()
  const documents = useDocumentsStore()
  const isOpen = ref(false)
  const typed = ref('')

  const suggestions = computed<LinkSuggestion[]>(() => {
    if (!isOpen.value || /^https?:/i.test(typed.value)) return []
    const query = typed.value.trim().toLowerCase()
    return documents.documents
      .filter(({ path }) => path !== documents.path && path.toLowerCase().includes(query))
      .slice(0, SUGGESTIONS)
      .map(({ path }) => ({
        path,
        name: documents.nameOf(path),
        detail: breadcrumb(documents.folderOf(path)) || documents.folderName,
      }))
  })

  function open() {
    isOpen.value = true
    app.popover = null
  }

  function close() {
    isOpen.value = false
    typed.value = ''
  }

  function apply() {
    const text = typed.value.trim()
    close()
    if (text) insertLink(urlFrom(text))
  }

  function choose({ path }: LinkSuggestion) {
    close()
    insertLink(escapeParens(relativeUrl(folderOf(documents.path), path)))
  }

  return { isOpen, typed, suggestions, open, close, apply, choose }
}
