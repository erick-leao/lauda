// Exportar o documento aberto para PDF, do nome do arquivo ao aviso de pronto.
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { t } from '@/config/i18n'
import { isBrowser } from '@/config/platform'
import { useDocumentsStore, useFolderStore } from '@/modules/workspace'
import { useAppStore } from '@/stores/app.store'
import { folderOf } from '@/utils/path'
import { paperFor } from '../domain/paper'
import { pdfService } from '../services/pdf.service'
import { layOutSheet } from '../services/sheet.service'

/** o que o sistema não aceita no nome de um arquivo */
const FORBIDDEN = /[\\/:*?"<>|]/g

interface Source {
  path: string
  title: string
  content: string
}

export const usePdfStore = defineStore('pdf', () => {
  const app = useAppStore()
  const documents = useDocumentsStore()
  const folder = useFolderStore()

  const isExporting = ref(false)
  /** quantos já ficaram prontos: quem quer comemorar observa */
  const savedCount = ref(0)
  const canExport = computed(() => !isExporting.value && !app.isHomeOpen && !app.openDiagram && !app.isSettingsOpen)

  /** pergunta onde salvar e grava; no navegador, abre a janela de impressão */
  async function exportDocument() {
    if (!canExport.value) return
    isExporting.value = true
    app.popover = null
    // a pessoa pode trocar de documento enquanto escolhe o lugar: vale o que estava aberto quando pediu
    const { path, title, content } = documents
    const target = isBrowser ? '' : await choosePath(path, title).catch(() => null)
    if (target !== null) await save({ path, title, content }, target)
    isExporting.value = false
  }

  const choosePath = (path: string, title: string) =>
    pdfService.choosePath(
      t('Exportar PDF'),
      `${title.replace(FORBIDDEN, '-')}.pdf`,
      folder.isOnDisk ? folderOf(path) : '',
    )

  /** grava um documento no lugar escolhido e diz como foi */
  async function save({ path, title, content }: Source, target: string) {
    const working = t('Criando o PDF…')
    const finish = () => {
      if (app.notice === working) app.notice = null
    }
    app.question = null
    app.notice = working
    const paper = paperFor(navigator.languages)
    let remove = () => {}
    try {
      const imageAddress = (url: string) => documents.imageAddress(url, path)
      remove = await layOutSheet(content, { title, look: app.look, paper, imageAddress })
      // a janela de impressão do navegador já mostra o que está acontecendo
      if (isBrowser) finish()
      const name = await pdfService.write(target, paper)
      finish()
      savedCount.value++
      if (!isBrowser) app.question = { text: t('PDF salvo: “{0}”.', name), confirm: t('Abrir§PDF'), onConfirm: open }
    } catch (error) {
      app.notice = t('Não consegui salvar o PDF: {0}', t(String(error)))
    } finally {
      remove()
    }
  }

  function open() {
    pdfService.openLast().catch(() => {
      app.notice = t('Não consegui abrir o PDF. Ele está na pasta que você escolheu.')
    })
  }

  return { isExporting, canExport, savedCount, exportDocument, save }
})
