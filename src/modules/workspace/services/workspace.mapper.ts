// Dos nomes do programa em Rust para os da interface.
import { isMac } from '@/config/platform'
import type { FolderListing, LoadedFile, OpenedFolder } from '../types/workspace.types'

export interface NativeDocument {
  p: string
  m: string
  mt: string
  /** aberto só para leitura */
  ro: boolean
}

export interface NativeListing {
  docs: { p: string; mt: string }[]
  vazias: string[]
  imagens: string[]
  cortado: boolean
}

export interface NativeFolder extends Omit<NativeListing, 'docs'> {
  raiz: string
  nome: string
  sel: string | null
  docs: NativeDocument[]
}

/** o Finder grava "é" como e + acento; os dois nomes levam ao mesmo arquivo */
export const normalizePath = (path: string) => (isMac ? path.normalize('NFC') : path)

const BOM = '\ufeff'

export function toLoadedFile({ p, m, mt, ro }: NativeDocument): LoadedFile {
  return {
    document: { path: normalizePath(p), content: m.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n') },
    info: {
      modifiedAt: mt,
      lineEnding: /\r\n/.test(m) ? '\r\n' : '\n',
      hasBom: m.startsWith(BOM),
      isReadOnly: ro,
    },
  }
}

/** o texto do editor como ele fica no arquivo */
export function toFileText(content: string, { lineEnding, hasBom }: LoadedFile['info']) {
  return (hasBom ? BOM : '') + (lineEnding === '\r\n' ? content.replace(/\n/g, '\r\n') : content)
}

export const toFolderListing = ({ docs, vazias, imagens, cortado }: NativeListing): FolderListing => ({
  files: docs.map(({ p, mt }) => ({ path: normalizePath(p), modifiedAt: mt })),
  emptyFolders: vazias.map(normalizePath),
  images: imagens,
  isTruncated: cortado,
})

export const toOpenedFolder = ({ raiz, nome, sel, docs, ...listing }: NativeFolder): OpenedFolder => ({
  ...toFolderListing({ ...listing, docs: [] }),
  root: raiz,
  name: nome,
  selected: sel ? normalizePath(sel) : undefined,
  files: docs.map(toLoadedFile),
})
