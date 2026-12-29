// Os documentos abertos e por onde a pessoa andou. O que está no disco fica em folder.store.ts.
import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import { isVsCode } from '@/config/platform'
import type { DocumentLink } from '@/modules/markdown'
import { fileUrl } from '@/services/native/client'
import { setup } from '@/services/vscode/client'
import { useAppStore } from '@/stores/app.store'
import { breadcrumb, folderOf as parentOf, foldersAbove, relativeUrl, resolveUrl } from '@/utils/path'
import { example } from '../services/example'
import { initiallyClosed, startingPath } from '../services/documents'
import { buildRows } from '../services/file-tree'
import { displayFolder, displayName, findFolderPages } from '../services/folder-pages'
import { isOtherFile, resolveLink } from '../services/links'
import { vscodeService } from '../services/vscode.service'
import { absolutePath } from '../services/workspace.service'
import type { Arrival, ItemKind, NewItem, TextDocument } from '../types/workspace.types'

export const useDocumentsStore = defineStore('documents', () => {
  const app = useAppStore()

  const documents = shallowRef<TextDocument[]>(example.documents)
  const folderName = ref(example.name)
  /** as imagens da pasta: caminho e endereço */
  const images = shallowRef<Record<string, string>>({ ...example.images })
  const emptyFolders = ref<string[]>([])
  const closedFolders = ref<Record<string, boolean>>({})

  const path = ref(
    example.documents.some((document) => document.path === example.firstPath)
      ? example.firstPath
      : example.documents[0].path,
  )
  const history = ref<string[]>([path.value])
  const historyIndex = ref(0)
  /** como a pessoa chegou ao documento; o editor observa para rolar até o lugar certo */
  const arrival = shallowRef<Arrival>({})

  /** o item que está sendo criado na lista */
  const creating = ref<NewItem | null>(null)
  /** a pasta recém-criada, em destaque na lista */
  const highlighted = ref<string | null>(null)
  /** muda a cada pasta aberta: o que foi guardado sobre os documentos de antes já não vale */
  const loadCount = ref(0)

  const content = computed(() => documents.value.find((document) => document.path === path.value)?.content ?? '')
  const pages = computed(() => findFolderPages(documents.value))
  const nameOf = (documentPath: string) => displayName(pages.value, documentPath)
  const folderOf = (documentPath: string) => displayFolder(pages.value, documentPath)
  const title = computed(() => nameOf(path.value))
  const folder = computed(() => folderOf(path.value))
  const canGoBack = computed(() => historyIndex.value > 0)
  const canGoForward = computed(() => historyIndex.value < history.value.length - 1)

  const rows = computed(() =>
    buildRows({
      documents: documents.value,
      pages: pages.value,
      emptyFolders: emptyFolders.value,
      closedFolders: closedFolders.value,
      currentPath: path.value,
      creating: creating.value,
    }),
  )

  /** a imagem da pasta que um endereço escrito no documento aberto aponta */
  function imageAddress(url: string): string | undefined {
    const imagePath = resolveUrl(parentOf(path.value), url)
    // no VS Code o texto aparece antes da lista de imagens; se ela não existir, o próprio <img> avisa
    return images.value[imagePath] ?? (isVsCode ? fileUrl(absolutePath(setup!.root, imagePath)) : undefined)
  }

  /** os outros documentos, com o endereço que um link do documento aberto usaria para chegar a cada um */
  const linkTargets = computed(() =>
    documents.value
      .filter((document) => document.path !== path.value)
      .map((document) => ({
        name: nameOf(document.path),
        detail: breadcrumb(folderOf(document.path)),
        url: relativeUrl(parentOf(path.value), document.path),
      })),
  )

  const has = (documentPath: string) => documents.value.some((document) => document.path === documentPath)
  const resolve = (link: DocumentLink, from = path.value) => resolveLink(link, from, documents.value, pages.value)

  /** o VS Code abre qualquer arquivo; se ele existe só se sabe no clique */
  const opensInVsCode = (link: DocumentLink) => isVsCode && isOtherFile(link)

  /** mostra na lista um item que está dentro de pastas recolhidas */
  function reveal(...folders: string[]) {
    const closed = { ...closedFolders.value }
    for (const name of folders) delete closed[name]
    closedFolders.value = closed
  }

  function toggleFolder(name: string) {
    closedFolders.value = { ...closedFolders.value, [name]: !closedFolders.value[name] }
  }

  function open(documentPath: string, how: Arrival = {}) {
    if (isVsCode && documentPath !== path.value) {
      vscodeService.show(documentPath, how.anchor)
      return
    }
    if (documentPath !== path.value) {
      history.value = [...history.value.slice(0, historyIndex.value + 1), documentPath]
      historyIndex.value = history.value.length - 1
    }
    path.value = documentPath
    reveal(...foldersAbove(documentPath))
    app.question = null
    creating.value = null
    highlighted.value = null
    app.isSearchOpen = false
    app.isHomeOpen = false
    // numa janela estreita a lista cobre o texto
    if (!app.isWide) app.sidebarChoice = false
    arrival.value = how
  }

  /** volta ou avança no caminho já feito */
  function step(by: -1 | 1) {
    const target = history.value[historyIndex.value + by]
    if (target === undefined) return
    historyIndex.value += by
    path.value = target
    app.question = null
    arrival.value = { keepsScroll: true }
  }

  function setContent(documentPath: string, newContent: string) {
    documents.value = documents.value.map((document) =>
      document.path === documentPath ? { ...document, content: newContent } : document,
    )
  }

  function add(document: TextDocument) {
    documents.value = [...documents.value, document]
  }

  function startCreating(kind: ItemKind, inFolder: string) {
    reveal(inFolder, ...foldersAbove(inFolder))
    app.popover = null
    highlighted.value = null
    creating.value = { kind, folder: inFolder }
  }

  function addFolder(folderPath: string) {
    emptyFolders.value = [...emptyFolders.value, folderPath]
    highlighted.value = folderPath
  }

  /** troca tudo: outra pasta foi aberta */
  function load(name: string, loaded: TextDocument[], options: { selected?: string; emptyFolders: string[] }) {
    const start = startingPath(loaded, options.selected)
    documents.value = loaded
    folderName.value = name
    emptyFolders.value = options.emptyFolders
    path.value = start
    history.value = [start]
    historyIndex.value = 0
    closedFolders.value = initiallyClosed(loaded)
    reveal(...foldersAbove(start))
    creating.value = null
    highlighted.value = null
    app.question = null
    app.openDiagram = null
    loadCount.value++
    arrival.value = {}
  }

  /** troca a lista mantendo o que está aberto: arquivos mudaram no disco */
  function replace(updated: TextDocument[], updatedEmptyFolders?: string[]) {
    documents.value = updated
    if (updatedEmptyFolders) emptyFolders.value = updatedEmptyFolders
    if (!has(path.value)) {
      path.value = updated[0].path
      history.value = [path.value]
      historyIndex.value = 0
      arrival.value = {}
      return
    }
    history.value = history.value.filter(has)
    const last = history.value.lastIndexOf(path.value)
    historyIndex.value = Math.max(0, Math.min(last, history.value.length - 1))
  }

  return {
    documents,
    folderName,
    images,
    emptyFolders,
    closedFolders,
    path,
    history,
    historyIndex,
    arrival,
    creating,
    highlighted,
    loadCount,
    content,
    pages,
    title,
    folder,
    canGoBack,
    canGoForward,
    rows,
    nameOf,
    folderOf,
    imageAddress,
    linkTargets,
    has,
    resolve,
    opensInVsCode,
    toggleFolder,
    open,
    step,
    setContent,
    add,
    startCreating,
    addFolder,
    load,
    replace,
  }
})
