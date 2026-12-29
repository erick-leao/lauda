import { computed, watch, type Ref } from 'vue'
import { useDocumentsStore } from '../stores/documents.store'
import { useFolderStore } from '../stores/folder.store'
import { pathForNewItem } from '../services/new-item'
import type { FileRow } from '../services/file-tree'

export function useFileList(list: Ref<HTMLElement | null>) {
  const documents = useDocumentsStore()
  const folder = useFolderStore()

  /** o nome abre o documento, ou a página da pasta; sem página, abre e fecha a pasta */
  function open(row: FileRow) {
    if (row.opens !== undefined) documents.open(row.opens)
    else documents.toggleFolder(row.path)
  }

  function create(name: string) {
    const item = documents.creating
    if (!item) return
    documents.creating = null
    const path = pathForNewItem(item, name, documents.documents, documents.emptyFolders)
    if (item.kind === 'folder') folder.createFolder(path)
    else folder.createDocument(path, { focusEnd: true })
  }

  function cancel() {
    documents.creating = null
  }

  // a linha do documento aberto, ou da pasta recém-criada, fica sempre à vista
  const wanted = computed(() => [documents.folderName, documents.path, documents.highlighted].join('\n'))
  let shown = ''
  watch(
    [wanted, () => documents.rows, list],
    () => {
      const row = list.value?.querySelector('.rw.fr') ?? list.value?.querySelector('.rw.on')
      if (!row || shown === wanted.value) return
      shown = wanted.value
      row.scrollIntoView({ block: 'nearest' })
    },
    { flush: 'post', immediate: true },
  )

  return { open, create, cancel }
}
