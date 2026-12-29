// Na versão de navegador, os cadernos guardados nele: a lista, abrir um ZIP, baixar e apagar.
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { t } from '@/config/i18n'
import { useAppStore } from '@/stores/app.store'
import { notebooksService, type Notebook } from '../services/notebooks.service'
import { useFolderStore } from './folder.store'

export const useNotebooksStore = defineStore('notebooks', () => {
  const app = useAppStore()
  const folder = useFolderStore()

  const list = ref<Notebook[]>([])
  /** um ZIP grande demora: o botão diz o que está acontecendo */
  const isImporting = ref(false)
  const isDownloading = ref(false)
  const current = computed(() => list.value.find((notebook) => notebook.name === folder.root))

  async function refresh() {
    list.value = await notebooksService.list().catch(() => list.value)
  }

  /** na tela inicial o aviso aparece nela; com um documento aberto, embaixo dele */
  function warn(message: string) {
    if (app.isHomeOpen) app.homeError = message
    else app.notice = message
  }

  async function openZip(file: File) {
    if (isImporting.value) return
    isImporting.value = true
    app.homeError = null
    try {
      // o caderno aberto pode ser o que este ZIP substitui: antes, o que falta gravar
      await folder.flush()
      await folder.open(await notebooksService.importZip(file))
    } catch (error) {
      warn(t('Não consegui abrir “{0}”: {1}', file.name, t(String(error))))
    } finally {
      isImporting.value = false
    }
  }

  async function chooseZip() {
    const file = await notebooksService.chooseZip()
    if (file) await openZip(file)
  }

  /** um caderno novo, já com o primeiro documento */
  async function create() {
    try {
      const name = await notebooksService.create(t('Meu caderno'))
      await folder.open(`${name}/${t('Início§documento')}.md`, { isNew: true })
    } catch (error) {
      warn(t('Não consegui criar o caderno: {0}', t(String(error))))
    }
  }

  async function download(name: string) {
    if (isDownloading.value) return
    isDownloading.value = true
    try {
      if (name === folder.root) await folder.flush()
      if (name === folder.root && folder.hasUnsaved()) {
        warn(t('Ainda há mudanças que não consegui salvar. O ZIP sairia sem elas.'))
        return
      }
      await notebooksService.download(name)
    } catch (error) {
      warn(t('Não consegui preparar o ZIP: {0}', t(String(error))))
    } finally {
      isDownloading.value = false
    }
  }

  async function remove(name: string) {
    try {
      await notebooksService.remove(name)
      if (name === folder.root) {
        folder.openExample()
        app.isHomeOpen = true
      }
    } catch (error) {
      warn(t('Não consegui apagar “{0}”: {1}', name, t(String(error))))
    }
  }

  return { list, current, isImporting, isDownloading, refresh, openZip, chooseZip, create, download, remove }
})
