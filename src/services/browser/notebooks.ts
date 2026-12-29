// Os arquivos de cada caderno, guardados no navegador de quem usa. Nada disto vai para o servidor.
// As regras são as mesmas do programa: src-tauri/src/arquivos.rs.
import { transact, type StoredFile, type StoredNotebook, type Tables } from './database'
import { CommandError } from './errors'
import { hideOtherImages, imageTypeOf, showImages } from './images'
import { readZip, writeZip } from './zip'

const MAX_DOCUMENTS = 4000
const MAX_DOCUMENT_BYTES = 8 * 1024 * 1024

export const isDocument = (path: string) => /\.(md|markdown)$/i.test(path)
const isHidden = (path: string) => path.split('/').some((part) => part.startsWith('.') || part === 'node_modules')
const countDocuments = (files: Pick<StoredFile, 'path' | 'isFolder'>[]) =>
  files.filter(({ path, isFolder }) => !isFolder && isDocument(path) && !isHidden(path)).length

let lastVersion = 0
/** sempre maior que a anterior, também entre abas e depois de recarregar */
const nextVersion = () => String((lastVersion = Math.max(lastVersion + 1, Date.now() * 1000)))

// ---- avisar quem mostra a lista de cadernos

const listeners = new Set<() => void>()
export function onNotebooksChange(listener: () => void) {
  listeners.add(listener)
}
const announce = () => listeners.forEach((listener) => listener())

// ---- a lista de cadernos

export interface Notebook {
  name: string
  documentCount: number
  /** tem mudanças que ainda não estão em nenhum ZIP baixado */
  hasChanges: boolean
}

const hasChanges = ({ changes, downloadedChanges }: StoredNotebook) => changes !== downloadedChanges

export async function listNotebooks(): Promise<Notebook[]> {
  const stored = await transact('readonly', (tables) => tables.allNotebooks())
  return stored
    .sort((a, b) => b.openedAt - a.openedAt)
    .map((notebook) => ({
      name: notebook.name,
      documentCount: notebook.documentCount,
      hasChanges: hasChanges(notebook),
    }))
}

/** um nome livre. Um caderno que já foi todo baixado dá lugar ao novo; com mudanças por baixar, ficam os dois */
async function freeName(tables: Tables, wanted: string, canReplace: boolean) {
  for (let n = 1; ; n++) {
    const name = n > 1 ? `${wanted} ${n}` : wanted
    const existing = await tables.notebook(name)
    if (!existing || (canReplace && !hasChanges(existing))) return name
  }
}

const newNotebook = (name: string, prefix = ''): StoredNotebook => ({
  name,
  prefix,
  openedAt: Date.now(),
  documentCount: 0,
  changes: 0,
  downloadedChanges: 0,
})

/** o nome do ZIP sem o que o navegador acrescenta a um arquivo baixado de novo, como em "notas (1).zip" */
export const notebookNameFrom = (fileName: string) =>
  fileName
    .replace(/\.zip$/i, '')
    .replace(/\s*\(\d+\)$/, '')
    .replace(/[\\/]/g, '-')
    .trim() || 'ZIP'

/** guarda o que está no ZIP e devolve o nome do caderno */
export async function importZip(fileName: string, zip: Blob): Promise<string> {
  const { prefix, items } = await readZip(zip)
  const name = await transact('readwrite', async (tables) => {
    const free = await freeName(tables, notebookNameFrom(fileName), true)
    await tables.remove(free)
    for (const { bytes, ...item } of items) {
      const [isFolder, size] = [!bytes, bytes?.byteLength ?? 0]
      await tables.putFile({ ...item, notebook: free, isFolder, size, version: nextVersion() })
      if (bytes) await tables.putContent(free, item.path, bytes)
    }
    const documentCount = countDocuments(items.map(({ path, bytes }) => ({ path, isFolder: !bytes })))
    await tables.putNotebook({ ...newNotebook(free, prefix), documentCount })
    return free
  })
  announce()
  return name
}

export async function createNotebook(wanted: string): Promise<string> {
  const name = await transact('readwrite', async (tables) => {
    const free = await freeName(tables, wanted, false)
    await tables.putNotebook(newNotebook(free))
    return free
  })
  announce()
  return name
}

/** o ZIP com tudo o que está no caderno, e como dizer que ele já foi entregue */
export async function exportZip(name: string): Promise<{ zip: Blob; confirm: () => Promise<void> }> {
  const { notebook, files } = await transact('readonly', async (tables) => ({
    notebook: await existing(tables, name),
    files: await tables.allFiles(name),
  }))
  const zip = await writeZip(notebook.prefix, files, async (file) => (file.isFolder ? null : readBytes(file)))
  return {
    zip,
    async confirm() {
      await transact('readwrite', async (tables) => {
        // o que foi escrito enquanto o ZIP era montado continua por baixar
        const current = await existing(tables, name)
        await tables.putNotebook({ ...current, downloadedChanges: notebook.changes })
      })
      announce()
    },
  }
}

export async function removeNotebook(name: string) {
  await transact('readwrite', (tables) => tables.remove(name))
  announce()
}

// ---- os arquivos de um caderno

async function existing(tables: Tables, name: string): Promise<StoredNotebook> {
  const notebook = await tables.notebook(name)
  if (!notebook) throw new CommandError('o caderno foi apagado deste navegador')
  return notebook
}

async function readBytes({ notebook, path }: StoredFile): Promise<ArrayBuffer> {
  const bytes = await transact('readonly', (tables) => tables.content(notebook, path))
  if (!bytes) throw new CommandError('o caderno foi apagado deste navegador')
  return bytes
}

export interface NotebookDocument {
  path: string
  text: string
  version: string
  isReadOnly: boolean
}

/** fora do UTF-8 o texto aparece, mas gravar mudaria o que está nele */
function toDocument({ path, version }: StoredFile, bytes: ArrayBuffer): NotebookDocument {
  try {
    const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes)
    return { path, text, version, isReadOnly: false }
  } catch {
    return { path, text: new TextDecoder('windows-1252').decode(bytes), version, isReadOnly: true }
  }
}

async function listingOf(name: string, files: StoredFile[]) {
  const visible = files.filter(({ path }) => !isHidden(path))
  const documents = visible.filter(({ path, isFolder }) => !isFolder && isDocument(path))
  const images = visible.filter(({ path, isFolder }) => !isFolder && imageTypeOf(path))
  await showImages(
    name,
    images.map((image) => ({
      path: image.path,
      version: image.version,
      read: () => readBytes(image),
    })),
  )

  const withFiles = new Set(files.filter(({ isFolder }) => !isFolder).flatMap(({ path }) => foldersAbove(path)))
  const folders = new Set(
    visible.filter(({ isFolder }) => isFolder).flatMap(({ path }) => [path, ...foldersAbove(path)]),
  )
  return {
    documents: documents.slice(0, MAX_DOCUMENTS),
    images: images.map(({ path }) => path),
    emptyFolders: [...folders].filter((folder) => !withFiles.has(folder)),
    isTruncated: documents.length > MAX_DOCUMENTS,
  }
}

function foldersAbove(path: string) {
  const parts = path.split('/').slice(0, -1)
  return parts.map((_, i) => parts.slice(0, i + 1).join('/'))
}

export async function openNotebook(name: string) {
  const files = await transact('readwrite', async (tables) => {
    const notebook = await tables.notebook(name)
    if (!notebook) throw new CommandError('sumiu')
    await tables.putNotebook({ ...notebook, openedAt: Date.now() })
    return tables.allFiles(name)
  })
  announce()
  const { documents, ...listing } = await listingOf(name, files)
  const readable = documents.filter(({ size }) => size <= MAX_DOCUMENT_BYTES)
  const contents = await transact('readonly', (tables) =>
    Promise.all(readable.map(({ path }) => tables.content(name, path))),
  )
  // outra aba apagou o caderno no meio da leitura
  if (contents.includes(undefined)) throw new CommandError('sumiu')
  hideOtherImages(name)
  return { ...listing, documents: readable.map((file, i) => toDocument(file, contents[i]!)) }
}

export async function listFiles(name: string) {
  return listingOf(
    name,
    await transact('readonly', async (tables) => {
      await existing(tables, name)
      return tables.allFiles(name)
    }),
  )
}

export const hasFile = async (name: string, path: string) =>
  !!(await transact('readonly', (tables) => tables.file(name, path)))

export async function readDocument(name: string, path: string) {
  const { file, bytes } = await transact('readonly', async (tables) => ({
    file: await tables.file(name, path),
    bytes: await tables.content(name, path),
  }))
  if (!file || !bytes) throw new CommandError('sumiu')
  if (file.size > MAX_DOCUMENT_BYTES) throw new CommandError('grande demais')
  return toDocument(file, bytes)
}

/** `seen` é a versão que a tela conhece: se o arquivo já é outro, não grava por cima */
export async function writeFile(name: string, path: string, bytes: ArrayBuffer, seen: string | null) {
  const version = await transact('readwrite', async (tables) => {
    const notebook = await existing(tables, name)
    const before = await tables.file(name, path)
    if (seen === null && before) throw new CommandError('existe')
    if (seen !== null && before?.version !== seen) throw new CommandError('mudou')
    const next = nextVersion()
    await tables.putFile({
      ...before,
      notebook: name,
      path,
      isFolder: false,
      size: bytes.byteLength,
      version: next,
      modifiedAt: Date.now(),
    })
    await tables.putContent(name, path, bytes)
    await tables.putNotebook({
      ...notebook,
      changes: notebook.changes + 1,
      documentCount: notebook.documentCount + (!before && isDocument(path) ? 1 : 0),
    })
    return next
  })
  announce()
  return version
}

export async function createFolder(name: string, path: string) {
  await transact('readwrite', async (tables) => {
    const notebook = await existing(tables, name)
    if (await tables.file(name, path)) return
    await tables.putFile({
      notebook: name,
      path,
      isFolder: true,
      size: 0,
      version: nextVersion(),
      modifiedAt: Date.now(),
    })
    await tables.putNotebook({ ...notebook, changes: notebook.changes + 1 })
  })
  announce()
}

// ---- mudar de lugar e apagar

const folderOf = (path: string) => path.split('/').slice(0, -1).join('/')

/** o arquivo ou a pasta de um caminho, com tudo o que há dentro */
const itemsAt = (files: StoredFile[], path: string) =>
  files.filter((file) => file.path === path || file.path.startsWith(path + '/'))

/** aqui uma pasta só existe pelo que tem dentro; no disco ela fica quando o último arquivo sai, e aqui também */
async function keepFolder(tables: Tables, notebook: string, path: string) {
  if (!path || itemsAt(await tables.allFiles(notebook), path).length) return
  await tables.putFile({
    notebook,
    path,
    isFolder: true,
    size: 0,
    version: nextVersion(),
    modifiedAt: Date.now(),
  })
}

/** muda um arquivo ou uma pasta de nome ou de lugar, nunca por cima de outro */
export async function moveItem(name: string, from: string, to: string) {
  if (to.startsWith(from + '/')) throw new CommandError('uma pasta não cabe dentro dela mesma')
  await transact('readwrite', async (tables) => {
    const notebook = await existing(tables, name)
    const files = await tables.allFiles(name)
    const moving = itemsAt(files, from)
    if (!moving.length) throw new CommandError('sumiu')
    if (itemsAt(files, to).length) throw new CommandError('existe')
    for (const file of moving) {
      const path = to + file.path.slice(from.length)
      const bytes = await tables.content(name, file.path)
      await tables.removeFile(name, file.path)
      await tables.putFile({ ...file, path })
      if (bytes) await tables.putContent(name, path, bytes)
    }
    await keepFolder(tables, name, folderOf(from))
    await tables.putNotebook({ ...notebook, changes: notebook.changes + 1 })
  })
  announce()
}

export async function removeItem(name: string, path: string) {
  await transact('readwrite', async (tables) => {
    const notebook = await existing(tables, name)
    const removing = itemsAt(await tables.allFiles(name), path)
    if (!removing.length) return
    for (const file of removing) await tables.removeFile(name, file.path)
    await keepFolder(tables, name, folderOf(path))
    await tables.putNotebook({
      ...notebook,
      changes: notebook.changes + 1,
      documentCount: notebook.documentCount - countDocuments(removing),
    })
  })
  announce()
}
