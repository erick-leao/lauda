// Os cadernos guardados neste navegador, no IndexedDB: funciona também num endereço http comum, sem certificado.

export interface StoredNotebook {
  /** o nome do ZIP; é também a chave, como o caminho de uma pasta no computador */
  name: string
  /** a pasta que envolvia tudo dentro do ZIP, com "/" no fim; ela volta quando o ZIP é baixado */
  prefix: string
  openedAt: number
  documentCount: number
  /** quantas mudanças o caderno já teve, e em qual delas foi baixado */
  changes: number
  downloadedChanges: number
}

export interface StoredFile {
  notebook: string
  path: string
  /** null numa pasta */
  content: Blob | null
  /** muda a cada gravação; faz o papel da data do arquivo no disco */
  version: string
  modifiedAt: number
  /** as permissões que vieram no ZIP, para voltarem iguais */
  attributes?: { external: number; madeBy: number }
}

const NAME = 'lauda'
const VERSION = 1

let opened: Promise<IDBDatabase> | undefined

const promised = <T>(request: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })

function openDatabase() {
  const request = indexedDB.open(NAME, VERSION)
  request.onupgradeneeded = () => {
    request.result.createObjectStore('notebooks', { keyPath: 'name' })
    request.result.createObjectStore('files', { keyPath: ['notebook', 'path'] })
  }
  return promised(request).then((database) => {
    // o navegador pode fechar o banco sozinho; a próxima leitura abre de novo
    database.onclose = () => (opened = undefined)
    return database
  })
}

/** todos os arquivos de um caderno: em [nome, caminho], uma lista vem sempre depois de qualquer texto */
const filesOf = (notebook: string) => IDBKeyRange.bound([notebook], [notebook, []])

function tablesOf(transaction: IDBTransaction) {
  const notebooks = transaction.objectStore('notebooks')
  const files = transaction.objectStore('files')
  return {
    notebook: (name: string): Promise<StoredNotebook | undefined> => promised(notebooks.get(name)),
    allNotebooks: (): Promise<StoredNotebook[]> => promised(notebooks.getAll()),
    putNotebook: (notebook: StoredNotebook) => promised(notebooks.put(notebook)),
    file: (notebook: string, path: string): Promise<StoredFile | undefined> => promised(files.get([notebook, path])),
    allFiles: (notebook: string): Promise<StoredFile[]> => promised(files.getAll(filesOf(notebook))),
    putFile: (file: StoredFile) => promised(files.put(file)),
    async remove(notebook: string) {
      await promised(files.delete(filesOf(notebook)))
      await promised(notebooks.delete(notebook))
    },
  }
}

export type Tables = ReturnType<typeof tablesOf>

/** faz tudo ou nada: só termina quando o navegador confirma que guardou */
export async function transact<T>(mode: IDBTransactionMode, work: (tables: Tables) => Promise<T>): Promise<T> {
  opened ??= openDatabase()
  const database = await opened.catch((error) => {
    opened = undefined
    throw error
  })
  const transaction = database.transaction(['notebooks', 'files'], mode)
  const finished = new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve()
    transaction.onabort = () => reject(transaction.error)
  })
  finished.catch(() => {})
  let result: T
  try {
    result = await work(tablesOf(transaction))
  } catch (error) {
    // na falta de espaço ela para sozinha, e só ela sabe o motivo
    if (transaction.error) throw transaction.error
    transaction.abort()
    throw error
  }
  await finished
  return result
}
