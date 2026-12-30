// A pasta aberta no computador: abrir, salvar sozinho e acompanhar o que muda no disco.
import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import { t } from '@/config/i18n'
import { isBrowser, isVsCode } from '@/config/platform'
import { joinEdits } from '@/modules/markdown'
import { preferences, type StoredRecent } from '@/services/storage/preferences'
import { useAppStore } from '@/stores/app.store'
import { nameOf, titleOf } from '@/utils/path'
import { sortDocuments } from '../services/documents'
import { example } from '../services/example'
import { emptyFoldersAfter, isInside, movedPath } from '../services/moves'
import { relinker } from '../services/relink'
import { createTypingSteps } from '../services/typing-steps'
import { vscodeService } from '../services/vscode.service'
import {
  absolutePath,
  alreadyExists,
  isConflict,
  isMissing,
  lastPartOf,
  workspaceService,
} from '../services/workspace.service'
import type {
  Arrival,
  FileInfo,
  FolderListing,
  LoadedFile,
  Move,
  SaveState,
  TextDocument,
} from '../types/workspace.types'
import { useDocumentsStore } from './documents.store'
import { useRecentsStore } from './recents.store'

const SAVE_DELAY = 500
const RETRY_DELAY = 5000
const MAX_COPIES = 50
const MAX_DELIVERIES = 5

/** o que mudou no texto de um documento quando os links dele foram acertados */
export interface RelinkedText {
  before: string
  after: string
}

export interface RelocationResult {
  /** os documentos com links acertados, pelo caminho novo */
  relinked: Map<string, RelinkedText>
  /** os que só podem ser lidos e ficaram com o link antigo */
  outdated: number
}

const NEW_FILE: FileInfo = { modifiedAt: null, lineEnding: '\n' }

export const useFolderStore = defineStore('folder', () => {
  const app = useAppStore()
  const documents = useDocumentsStore()
  const recents = useRecentsStore()

  /** o caminho da pasta no computador; null no caderno de exemplo */
  const root = ref<string | null>(null)
  /** uma pasta escolhida que ainda não tem documentos: o próximo novo nasce nela */
  const emptyRoot = shallowRef<{ root: string; name: string } | null>(null)
  const saveState = ref<SaveState>('saved')
  const isOnDisk = computed(() => root.value !== null)

  let infos = new Map<string, FileInfo>()
  /** no VS Code, o último texto em que ele e o Lauda concordaram */
  let agreed = ''
  const steps = createTypingSteps(SAVE_DELAY)
  let isFirstLetter = false
  /** o que falta gravar: caminho e texto */
  const pending = new Map<string, string>()
  let isSaving = false
  let isRefreshing = false
  /** arquivos estão mudando de lugar no disco */
  let isMoving = false
  /** conta essas mudanças: uma leitura começada antes de uma delas já não vale */
  let moveCount = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  /** as gravações vão uma de cada vez */
  let queue: Promise<void> = Promise.resolve()

  const hasUnsaved = () => pending.size > 0 || isSaving || isMoving

  function takeIn({ document, info }: LoadedFile): TextDocument {
    infos.set(document.path, info)
    return document
  }

  // ---- abrir

  async function open(path: string, { isNew = false, select }: { isNew?: boolean; select?: string } = {}) {
    await flush()
    if (pending.size) {
      app.notice = t('Ainda há mudanças que não consegui salvar. Não troquei de pasta para não perder nada.')
      return
    }
    let folder
    try {
      folder = await workspaceService.open(path, isNew)
    } catch (error) {
      recents.forget(path)
      app.isHomeOpen = true
      app.homeError = isMissing(error)
        ? t('“{0}” não está mais nesse lugar.', lastPartOf(path))
        : t('Não consegui abrir “{0}”.', lastPartOf(path))
      return
    }
    if (!folder.files.length) {
      waitForFirst(folder)
      return
    }

    root.value = folder.root
    emptyRoot.value = null
    infos = new Map()
    agreed = folder.files[0].document.content
    pending.clear()
    documents.images = workspaceService.imageUrls(folder.root, folder.images)
    const selected = select ?? folder.selected
    documents.load(folder.name, sortDocuments(folder.files.map(takeIn)), {
      selected,
      emptyFolders: folder.emptyFolders,
    })
    app.isHomeOpen = false
    app.homeError = null
    app.notice = folder.isTruncated ? t('Pasta muito grande: mostrei só uma parte dos arquivos.') : null
    if (!selected && !isBrowser) recents.remember({ c: folder.root, k: 'dir', n: folder.name, s: folder.files.length })
  }

  /** uma pasta sem documentos fica à espera do primeiro, na tela inicial */
  function waitForFirst(folder: { root: string; name: string }) {
    root.value = null
    emptyRoot.value = folder
    app.isHomeOpen = true
    app.homeError = isBrowser
      ? t('O ZIP “{0}” não tem documentos Markdown. “Novo documento” cria o primeiro nele.', folder.name)
      : t('A pasta “{0}” ainda não tem documentos. “Novo documento” cria o primeiro nela.', folder.name)
  }

  function loadExample() {
    root.value = null
    pending.clear()
    documents.images = { ...example.images }
    documents.load(example.name, example.documents, { selected: example.firstPath, emptyFolders: [] })
  }

  /** o caderno de exemplo, no lugar da pasta que estava aberta */
  function openExample() {
    if (root.value !== null) loadExample()
    app.isHomeOpen = false
    app.homeError = null
  }

  /** o caminho completo de um documento, como o sistema escreve */
  const fullPathOf = (path: string) => absolutePath(root.value!, path)

  /** como um documento aparece nos recentes */
  function recentOf(path: string): StoredRecent {
    const where = [documents.folderName, ...documents.folderOf(path).split('/').filter(Boolean)].join(' / ')
    return { c: fullPathOf(path), k: 'doc', n: documents.nameOf(path), s: where }
  }

  // ---- salvar sozinho, meio segundo depois da última mudança

  function scheduleFlush(delay: number) {
    clearTimeout(timer)
    timer = setTimeout(flush, delay)
  }

  function saveSoon(path: string, content: string) {
    pending.set(path, content)
    // no VS Code a primeira letra vai na hora: com o arquivo já marcado, fechar a aba em seguida pergunta se é para salvar
    isFirstLetter ||= isVsCode && saveState.value === 'saved'
    steps.onTyping()
    scheduleFlush(isFirstLetter ? 0 : SAVE_DELAY)
    saveState.value = 'saving'
  }

  /** muda o texto de um documento; devolve false se ele não pode ser mudado */
  function edit(path: string, content: string) {
    if (isOnDisk.value && infos.get(path)?.isReadOnly) {
      app.notice = t('Este arquivo não está em UTF-8. Abri só para leitura, para não estragar os acentos.')
      return false
    }
    documents.setContent(path, content)
    if (isOnDisk.value) saveSoon(path, content)
    return true
  }

  function createDocument(path: string, how: Arrival = {}) {
    const content = `# ${titleOf(path)}
`
    if (isVsCode) {
      vscodeService.createDocument(path, content).catch((error) => {
        app.notice = t('Não consegui salvar: {0}', t(String(error)))
      })
      return
    }
    documents.add({ path, content })
    documents.open(path, how)
    if (!isOnDisk.value) return
    infos.set(path, { ...NEW_FILE })
    saveSoon(path, content)
  }

  function flush(): Promise<void> {
    clearTimeout(timer)
    if (pending.size) queue = queue.then(writePending)
    return queue
  }

  async function writePending() {
    isSaving = true
    let failure: unknown = null
    for (const [path, content] of [...pending]) {
      const info = infos.get(path) ?? { ...NEW_FILE }
      pending.delete(path)
      if (isFirstLetter) steps.onFirst(content)
      isFirstLetter = false
      try {
        info.modifiedAt = await workspaceService.write(root.value!, path, content, info)
        infos.set(path, info)
        agreed = content
      } catch (error) {
        if (isConflict(error)) await (isVsCode ? joinVersions(path) : keepBothVersions(path, content))
        else {
          // o que foi escrito enquanto isso é mais novo do que o que falhou
          if (!pending.has(path)) pending.set(path, content)
          failure = error
        }
      }
    }
    isSaving = false
    if (failure !== null) {
      saveState.value = 'error'
      app.notice = t('Não consegui salvar: {0}', t(String(failure)))
      scheduleFlush(RETRY_DELAY)
    } else if (!pending.size) saveState.value = isVsCode ? 'unsaved' : 'saved'
  }

  /** o arquivo mudou fora do Lauda: guarda a versão daqui ao lado e mostra a do disco */
  async function keepBothVersions(path: string, savedContent: string) {
    const content = documents.documents.find((document) => document.path === path)?.content ?? savedContent
    const info: FileInfo = { ...(infos.get(path) ?? NEW_FILE), modifiedAt: null }
    const base = path.replace(/\.(md|markdown)$/i, '')

    let copyPath = ''
    let modifiedAt: string | null = null
    for (let n = 1; n < MAX_COPIES; n++) {
      copyPath = `${base} (${t('minha versão')}${n > 1 ? ' ' + n : ''}).md`
      try {
        modifiedAt = await workspaceService.write(root.value!, copyPath, content, info)
        break
      } catch (error) {
        if (alreadyExists(error)) continue
        app.notice = t('Não consegui salvar “{0}”: {1}', nameOf(path), t(String(error)))
        return
      }
    }
    infos.set(copyPath, { ...info, modifiedAt })
    pending.delete(path)
    const fromDisk = await workspaceService.read(path).catch(() => null)
    documents.replace(
      sortDocuments([
        ...documents.documents.filter((document) => document.path !== path && document.path !== copyPath),
        ...(fromDisk ? [takeIn(fromDisk)] : []),
        { path: copyPath, content },
      ]),
    )
    app.notice = t('“{0}” mudou fora do Lauda. Guardei a sua versão em “{1}”.', nameOf(path), nameOf(copyPath))
  }

  // ---- no VS Code, o texto é dele: outro editor, o desfazer e a formatação também o mudam

  /** o documento mudou do lado de lá */
  function takeFromHost(file: LoadedFile) {
    // com algo por entregar, a gravação vai ser recusada e joinVersions cuida das duas
    if (hasUnsaved()) return
    const { path, content } = takeIn(file)
    agreed = content
    documents.setContent(path, content)
  }

  /** os dois lados mudaram: fica o que cada um fez, e no mesmo trecho vale o que foi escrito aqui */
  async function joinVersions(path: string) {
    const file = await workspaceService.read(path).catch(() => null)
    if (!file) {
      pending.set(path, documents.content)
      scheduleFlush(RETRY_DELAY)
      return
    }
    const theirs = takeIn(file).content
    const { content, hasConflict } = joinEdits(agreed, documents.content, theirs)
    if (hasConflict)
      app.notice = t('Este trecho também mudou fora do Lauda. Ficou o que você escreveu; desfazer traz o outro.')
    agreed = theirs
    pending.delete(path)
    documents.setContent(path, content)
    if (content === theirs) return
    pending.set(path, content)
    scheduleFlush(0)
  }

  function markSaved(isSaved: boolean) {
    if (isSaved) steps.onSaved()
    if (!hasUnsaved()) saveState.value = isSaved ? 'saved' : 'unsaved'
  }

  /** entrega tudo o que falta, também o que uma recusa tiver mandado juntar */
  async function deliver() {
    for (let n = 0; hasUnsaved() && n < MAX_DELIVERIES; n++) await flush()
  }

  async function travel(direction: 'undo' | 'redo') {
    await deliver()
    do {
      if (hasUnsaved()) return
      takeFromHost(await vscodeService.travel(direction))
    } while (steps.isMiddle(documents.content))
  }

  // ---- ao voltar para a janela, traz o que mudou no disco

  async function refresh() {
    // no VS Code o que está por entregar não corre risco: daqui não sai mudança para o documento aberto
    const isBusy = () => hasUnsaved() && !isVsCode
    if (!isOnDisk.value || isBusy() || isRefreshing) return
    isRefreshing = true
    try {
      await readChanges(root.value!, isBusy)
    } catch {
      // a pasta pode ter sumido, como um pen drive tirado: fica o que já estava aberto
    } finally {
      isRefreshing = false
    }
  }

  async function readChanges(folder: string, isBusy: () => boolean) {
    const movesBefore = moveCount
    const listing = await workspaceService.list()
    const changed = listing.files.filter(
      ({ path, modifiedAt }) => !documents.has(path) || infos.get(path)?.modifiedAt !== modifiedAt,
    )
    const loaded = new Map<string, LoadedFile>()
    for (const { path } of changed) {
      // no VS Code o documento aberto só muda por takeFromHost
      if (isVsCode && path === documents.path) continue
      const file = await workspaceService.read(path).catch(() => null)
      if (file) loaded.set(path, file)
    }

    const onDisk = new Set(listing.files.map((file) => file.path))
    let removed = documents.documents.filter((document) => !onDisk.has(document.path))
    // com a lista cortada, ou se tudo sumiu de uma vez, não dá para saber o que foi apagado
    if (listing.isTruncated || removed.length === documents.documents.length) removed = []

    // a pessoa pode ter trocado de pasta ou escrito algo enquanto líamos
    if (root.value !== folder || isBusy() || moveCount !== movesBefore) return
    documents.images = workspaceService.imageUrls(folder, listing.images)
    if (!loaded.size && !removed.length) return
    const gone = new Set(removed.map((document) => document.path))
    if (gone.has(documents.path)) app.notice = t('“{0}” foi apagado ou movido fora do Lauda.', nameOf(documents.path))
    documents.replace(
      sortDocuments([
        ...documents.documents.filter((document) => !gone.has(document.path) && !loaded.has(document.path)),
        ...[...loaded.values()].map(takeIn),
      ]),
      listing.emptyFolders,
    )
  }

  // ---- mudar arquivos de nome e de lugar, e apagar

  /**
   * Mexe nos arquivos na vez das gravações e só depois na tela, de uma vez: o que for escrito nesse meio tempo,
   * ou que ainda não deu para salvar, espera e vai para o lugar certo. Recebe como a pasta ficou no disco; no caderno de exemplo não há disco.
   */
  async function changeFiles<T>(
    onDisk: (root: string) => Promise<void>,
    onScreen: (listing: FolderListing | null) => T,
  ): Promise<T | null> {
    const folder = root.value
    if (folder === null) return onScreen(null)
    flush()
    const turn = queue.then(async () => {
      if (root.value !== folder) return null
      isMoving = true
      try {
        await onDisk(folder)
        const listing = await workspaceService.list().catch(() => null)
        moveCount++
        return root.value === folder ? onScreen(listing) : null
      } finally {
        isMoving = false
      }
    })
    queue = turn.then(
      () => {},
      () => {},
    )
    return turn
  }

  function showImagesOf(listing: FolderListing | null, pathOf: (path: string) => string | null) {
    if (listing) documents.images = workspaceService.imageUrls(root.value!, listing.images)
    else
      documents.images = Object.fromEntries(
        Object.entries(documents.images).flatMap(([path, url]) => {
          const next = pathOf(path)
          return next === null ? [] : [[next, url]]
        }),
      )
  }

  /** acerta os recentes que estão nesta pasta */
  function updateRecents(pathOf: (path: string) => string | null) {
    if (!isOnDisk.value) return
    const start = fullPathOf('')
    recents.update((item) => {
      if (!item.c.startsWith(start)) return item
      const path = item.c.slice(start.length).replace(/\\/g, '/')
      const next = pathOf(path)
      if (next === null) return null
      if (next === path) return item
      return item.k === 'doc' ? recentOf(next) : { ...item, c: fullPathOf(next), n: nameOf(next) }
    })
  }

  /** passa para o caminho novo o que está guardado por documento */
  function rekey<T>(map: Map<string, T>, pathOf: (path: string) => string | null) {
    const entries = [...map]
    map.clear()
    for (const [path, value] of entries) {
      const next = pathOf(path)
      if (next !== null) map.set(next, value)
    }
  }

  /**
   * Muda arquivos de nome ou de lugar e acerta os links de todos os documentos.
   * `undoing` são os textos que uma mudança anterior acertou: os que ninguém mexeu voltam iguais.
   */
  function relocate(moves: Move[], undoing?: RelocationResult['relinked']) {
    return changeFiles(
      (folder) => workspaceService.move(folder, moves),
      (listing): RelocationResult => {
        const pathOf = (path: string) => movedPath(path, moves)
        const relink = relinker(documents.documents, moves)
        const relinked = new Map<string, RelinkedText>()
        let outdated = 0
        const updated = documents.documents.map((document) => {
          const path = pathOf(document.path)
          const before = document.content
          const undone = undoing?.get(document.path)
          let after = undone?.after === before ? undone.before : relink(document.path, before)
          if (after !== before && isOnDisk.value && infos.get(document.path)?.isReadOnly) {
            outdated++
            after = before
          }
          if (after !== before) relinked.set(path, { before, after })
          return path === document.path && after === before ? document : { path, content: after }
        })
        const leftBehind = moves.map(({ from }) => from)
        const emptyFolders =
          listing?.emptyFolders ?? emptyFoldersAfter(documents.emptyFolders.map(pathOf), updated, leftBehind)

        rekey(infos, pathOf)
        rekey(pending, pathOf)
        showImagesOf(listing, pathOf)
        documents.relocate(sortDocuments(updated), emptyFolders, { pathOf, relink })
        updateRecents(pathOf)
        if (isOnDisk.value) for (const [path, { after }] of relinked) saveSoon(path, after)
        return { relinked, outdated }
      },
    )
  }

  /** manda arquivos e pastas para a Lixeira, ou apaga de vez; devolve se apagou */
  async function remove(paths: string[], { isForever = false } = {}) {
    const isDone = await changeFiles(
      (folder) => workspaceService.remove(folder, paths, isForever),
      (listing) => {
        const isGone = (path: string) => paths.some((gone) => path === gone || isInside(path, gone))
        const pathOf = (path: string) => (isGone(path) ? null : path)
        const left = documents.documents.filter(({ path }) => !isGone(path))
        rekey(infos, pathOf)
        rekey(pending, pathOf)
        updateRecents(pathOf)
        if (!left.length) {
          const folder = root.value && { root: root.value, name: documents.folderName }
          loadExample()
          if (folder) waitForFirst(folder)
          return true
        }
        showImagesOf(listing, pathOf)
        documents.dropMissing(
          left,
          listing?.emptyFolders ??
            emptyFoldersAfter(
              documents.emptyFolders.filter((path) => !isGone(path)),
              left,
              paths,
            ),
        )
        return true
      },
    )
    return !!isDone
  }

  // ---- a troca de idioma recarrega a página

  /** guarda o que estava aberto; devolve false se ainda há algo por salvar */
  async function prepareReload() {
    await flush()
    if (pending.size) return false
    preferences.set('volta', root.value ? { raiz: root.value, doc: documents.path, inicio: app.isHomeOpen } : undefined)
    return true
  }

  async function restoreAfterReload() {
    const before = preferences.get('volta')
    if (!before) return
    preferences.set('volta', undefined)
    await open(before.raiz, { select: before.doc })
    if (root.value === before.raiz) app.isHomeOpen = before.inicio
  }

  // ---- pastas e imagens

  async function createFolder(path: string) {
    documents.addFolder(path)
    if (!isOnDisk.value) return
    await workspaceService.createFolder(path).catch((error) => {
      app.notice = t('Não consegui criar a pasta: {0}', t(String(error)))
    })
  }

  async function saveImage(path: string, file: File) {
    if (!isOnDisk.value) return
    try {
      await workspaceService.writeImage(path, await file.arrayBuffer())
    } catch (error) {
      app.notice = t('Não consegui guardar a imagem: {0}', t(String(error)))
    }
  }

  return {
    root,
    emptyRoot,
    saveState,
    isOnDisk,
    hasUnsaved,
    open,
    openExample,
    fullPathOf,
    recentOf,
    edit,
    createDocument,
    flush,
    refresh,
    relocate,
    remove,
    prepareReload,
    restoreAfterReload,
    createFolder,
    saveImage,
    takeFromHost,
    markSaved,
    deliver,
    travel,
  }
})
