// Renomear, mover e apagar um item da lista, e contar à pessoa o que aconteceu.
import { computed } from 'vue'
import { t, tn } from '@/config/i18n'
import { isBrowser } from '@/config/platform'
import { documentLinksOf } from '@/modules/markdown'
import { useAppStore } from '@/stores/app.store'
import {
  canMoveTo,
  documentsOfItem,
  pathsOfItem,
  planMove,
  reversed,
  type FolderContents,
  type Item,
  type MovePlan,
} from '../services/moves'
import { cleanName } from '../services/new-item'
import { alreadyExists, hasNoTrash, isCanceled, isMissing } from '../services/workspace.service'
import { useDocumentsStore } from '../stores/documents.store'
import { useFolderStore, type RelocationResult } from '../stores/folder.store'

/** por quanto tempo dá para desfazer pelo aviso */
const UNDO_TIME = 12_000

export function useItemActions() {
  const app = useAppStore()
  const documents = useDocumentsStore()
  const folder = useFolderStore()

  const contents = (): FolderContents => ({
    documents: documents.documents,
    emptyFolders: documents.emptyFolders,
    images: Object.keys(documents.images),
  })

  const nameOfFolder = (path: string) => path.split('/').pop() || documents.folderName

  function explain(error: unknown, name: string) {
    if (alreadyExists(error)) app.notice = t('Já existe “{0}” nesse lugar.', name)
    else if (isMissing(error)) app.notice = t('“{0}” não está mais nesse lugar.', name)
    else app.notice = t('Não consegui mudar “{0}”: {1}', name, t(String(error)))
    // o disco pode não estar como a lista mostra
    folder.refresh()
  }

  async function relocate({ path, moves }: MovePlan, name: string, undoing?: RelocationResult['relinked']) {
    try {
      const result = await folder.relocate(moves, undoing)
      if (result) documents.pointTo(path)
      return result
    } catch (error) {
      explain(error, name)
      return null
    }
  }

  function linksReport({ relinked, outdated }: RelocationResult) {
    const count = relinked.size
    return [
      count && tn(count, 'Links acertados em {0} documento.', 'Links acertados em {0} documentos.'),
      outdated &&
        tn(
          outdated,
          '{0} documento só para leitura ficou com o link antigo.',
          '{0} documentos só para leitura ficaram com o link antigo.',
        ),
    ].filter(Boolean)
  }

  /** conta o que mudou, com um botão para voltar atrás */
  function offerUndo(text: string, item: Item, { moves }: MovePlan, result: RelocationResult) {
    const question = {
      text: [text, ...linksReport(result)].join(' '),
      confirm: t('Desfazer'),
      onConfirm: () => void relocate({ path: item.path, moves: reversed(moves) }, item.name, result.relinked),
    }
    app.question = question
    setTimeout(() => {
      if (app.question === question) app.question = null
    }, UNDO_TIME)
  }

  async function rename(item: Item, typed: string) {
    const name = cleanName(typed)
    const plan = name && planMove(item, { name }, contents())
    if (plan === null) app.notice = t('Já existe “{0}” nesse lugar.', name)
    else if (plan && plan.moves.length) {
      const result = await relocate(plan, item.name)
      // sem links para acertar, o nome novo na lista já diz tudo
      if (result && (result.relinked.size || result.outdated))
        offerUndo(t('“{0}” agora se chama “{1}”.', item.name, name), item, plan, result)
    }
    documents.renaming = null
  }

  async function move(item: Item, target: string) {
    app.popover = null
    if (!canMoveTo(item, target)) return
    const plan = planMove(item, { folder: target }, contents())
    if (!plan) {
      app.notice = t('Já existe “{0}” em “{1}”.', item.name, nameOfFolder(target))
      return
    }
    const result = await relocate(plan, item.name)
    if (result) offerUndo(t('“{0}” agora está em “{1}”.', item.name, nameOfFolder(target)), item, plan, result)
  }

  /** o que a pessoa precisa saber antes de apagar */
  function removalOf(item: Item) {
    const inItem = new Set(documentsOfItem(item, contents()).map(({ path }) => path))
    const linking = documents.documents.filter(
      ({ path, content }) =>
        !inItem.has(path) &&
        documentLinksOf(content).some((link) => inItem.has(documents.resolve(link, path)?.path ?? '')),
    )
    return {
      /** os outros documentos que vão junto, fora o que o nome do item abre */
      insideCount: [...inItem].filter((path) => path !== item.opens).length,
      linkingCount: linking.length,
    }
  }

  async function remove(item: Item, { isForever = false } = {}) {
    app.popover = null
    try {
      await folder.remove(pathsOfItem(item, contents()), { isForever })
    } catch (error) {
      if (hasNoTrash(error))
        app.question = {
          text: t('Não consegui usar a Lixeira neste lugar. Apagar “{0}” de vez?', item.name),
          confirm: t('Apagar de vez'),
          onConfirm: () => void remove(item, { isForever: true }),
        }
      else if (!isCanceled(error)) app.notice = t('Não consegui apagar “{0}”: {1}', item.name, t(String(error)))
      folder.refresh()
    }
  }

  /** no navegador e no caderno de exemplo não há Lixeira */
  const usesTrash = computed(() => folder.isOnDisk && !isBrowser)
  const removeLabel = computed(() => (usesTrash.value ? t('Mover para a Lixeira') : t('Apagar')))

  return { rename, move, removalOf, remove, nameOfFolder, usesTrash, removeLabel }
}
