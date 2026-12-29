// Os arquivos do computador, pelos comandos do programa (src-tauri/src/main.rs).
import { isVsCode } from '@/config/platform'
import { fileUrl, invoke } from '@/services/native/client'
import type { FileInfo } from '../types/workspace.types'
import {
  normalizePath,
  toFileText,
  toFolderListing,
  toLoadedFile,
  toOpenedFolder,
  type NativeDocument,
  type NativeFolder,
  type NativeListing,
} from './workspace.mapper'

/** o arquivo mudou no disco depois que o abrimos, ou já existe um com esse nome */
export const isConflict = (error: unknown) => error === 'mudou' || error === 'existe'
export const alreadyExists = (error: unknown) => error === 'existe'
export const isMissing = (error: unknown) => error === 'sumiu'

const separatorOf = (path: string) => (path.includes('\\') ? '\\' : '/')

/** o caminho completo de um arquivo da pasta, como o sistema escreve */
export function absolutePath(root: string, path: string) {
  const separator = separatorOf(root)
  return root + separator + path.replace(/\//g, separator)
}

export const lastPartOf = (path: string) => path.split(/[\\/]/).filter(Boolean).pop() || path

export type FileChoice = 'folder' | 'file' | 'new'
const CHOICES: Record<FileChoice, string> = { folder: 'pasta', file: 'arquivo', new: 'novo' }

export const workspaceService = {
  /** mostra a janela do sistema; null se a pessoa desistir */
  choosePath: (choice: FileChoice, title: string, suggestedName: string) =>
    invoke<string | null>('escolher', { tipo: CHOICES[choice], titulo: title, nome: suggestedName }),

  open: async (path: string, isNew: boolean) =>
    toOpenedFolder(await invoke<NativeFolder>('abrir', { caminho: path, novo: isNew })),

  list: async () => toFolderListing(await invoke<NativeListing>('listar')),

  read: async (path: string) => toLoadedFile(await invoke<NativeDocument>('ler', { p: path })),

  /** grava e devolve a data nova; recusa se o arquivo não é mais o que vimos por último */
  write: (root: string, path: string, content: string, info: FileInfo) =>
    invoke<string>('gravar', { base: root, p: path, m: toFileText(content, info), visto: info.modifiedAt }),

  writeImage: (path: string, bytes: ArrayBuffer) =>
    invoke('gravar_imagem', { p: path, dados: isVsCode ? new Uint8Array(bytes) : [...new Uint8Array(bytes)] }),

  /** o arquivo ou pasta com que o programa foi chamado, uma vez só */
  takeRequested: () => invoke<string | null>('pedido'),

  createFolder: (path: string) => invoke('criar_pasta', { p: path }),

  /** o endereço de cada imagem da pasta */
  imageUrls: (root: string, images: string[]) =>
    Object.fromEntries(images.map((path) => [normalizePath(path), fileUrl(absolutePath(root, path))])),
}
