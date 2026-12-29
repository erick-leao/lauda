export interface TextDocument {
  /** a partir da pasta aberta, sempre com "/" */
  path: string
  content: string
}

/** como o arquivo está no disco; o editor trabalha só com o texto, e isto o devolve igual */
export interface FileInfo {
  /** a data que o programa viu por último; null para um arquivo que ainda não existe */
  modifiedAt: string | null
  lineEnding: '\n' | '\r\n'
  hasBom?: boolean
  /** não está em UTF-8: gravar estragaria os acentos */
  isReadOnly?: boolean
}

export interface LoadedFile {
  document: TextDocument
  info: FileInfo
}

export interface FolderListing {
  files: { path: string; modifiedAt: string }[]
  emptyFolders: string[]
  images: string[]
  /** a pasta é grande demais e só uma parte veio */
  isTruncated: boolean
}

export interface OpenedFolder extends Omit<FolderListing, 'files'> {
  /** o caminho da pasta no computador */
  root: string
  name: string
  files: LoadedFile[]
  /** o arquivo que foi pedido, quando o pedido era um arquivo */
  selected?: string
}

export type ItemKind = 'document' | 'folder'

/** o item que está sendo criado, com o campo do nome aberto na lista */
export interface NewItem {
  kind: ItemKind
  /** a pasta que recebe; a de um documento é a que tem o mesmo nome dele */
  folder: string
}

export interface Arrival {
  /** voltar e avançar mantêm a altura em que a pessoa estava */
  keepsScroll?: boolean
  /** o título onde parar, pela linha ou pelo nome */
  line?: number | null
  anchor?: string
  /** documento novo: o cursor já vai para o fim dele */
  focusEnd?: boolean
}

/** 'unsaved' só existe no VS Code: ele já tem o texto, e a pessoa ainda não salvou */
export type SaveState = 'saved' | 'saving' | 'unsaved' | 'error'

export interface ResolvedLink {
  path: string
  anchor?: string
}

/** um arquivo ou uma pasta que muda de nome ou de lugar */
export interface Move {
  from: string
  to: string
}

/** o que quem guarda algo por documento precisa para continuar certo depois de uma mudança */
export interface Relocation {
  pathOf: (path: string) => string
  /** um texto do documento com os links acertados; `path` é o caminho de antes */
  relink: (path: string, content: string) => string
}
