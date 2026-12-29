import { computed, watch, type Ref } from 'vue'
import { isMac } from '@/config/platform'
import { swallow } from '@/utils/dom'
import { useDocumentsStore } from '../stores/documents.store'
import { useFolderStore } from '../stores/folder.store'
import { useItemMenuStore } from '../stores/item-menu.store'
import { pathForNewItem } from '../services/new-item'
import type { FileRow } from '../services/file-tree'
import { anchorOf } from '../services/popover-place'

export function useFileList(list: Ref<HTMLElement | null>) {
  const documents = useDocumentsStore()
  const folder = useFolderStore()
  const menu = useItemMenuStore()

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

  /** pelo botão ··· ou com o botão direito, que abre o menu onde o ponteiro está */
  function openMenu(row: FileRow, e: MouseEvent) {
    const element = e.currentTarget as Element
    if (e.type === 'click') return menu.toggle(element, row)
    const page = element.closest('.app')!.getBoundingClientRect()
    const place = anchorOf(element)
    // pela tecla de menu não há ponteiro
    const y = e.clientY - page.top
    menu.openAt(row, e.button === 2 ? { left: e.clientX - page.left, top: y, bottom: y } : place)
  }

  /** com o foco numa linha: F2 renomeia e Delete apaga (no Mac, ⌘⌫) */
  function onRowKey(row: FileRow, e: KeyboardEvent) {
    const isDelete = isMac ? e.metaKey && e.key === 'Backspace' : e.key === 'Delete'
    if (e.key === 'F2') documents.startRenaming(row.type, row.path)
    else if (isDelete) menu.openAt(row, anchorOf(e.currentTarget as Element), 'remove')
    else return
    swallow(e)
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

  return { open, create, cancel, openMenu, onRowKey }
}
