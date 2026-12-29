// O que só existe dentro do VS Code: cada documento na sua aba, e o desfazer e o salvar que são dele.
import { onHostEvent, request } from '@/services/vscode/client'
import type { HostDocument } from '@/services/vscode/messages'
import type { LoadedFile } from '../types/workspace.types'
import { toLoadedFile } from './workspace.mapper'

export const vscodeService = {
  /** desfaz ou refaz no VS Code e devolve como o documento ficou */
  travel: async (direction: 'undo' | 'redo') =>
    toLoadedFile(await request<HostDocument>(direction === 'undo' ? 'desfazer' : 'refazer')),

  /** abre um arquivo da pasta na aba dele; devolve false se não existe */
  show: (path: string, anchor?: string) => request<boolean>('mostrar', { p: path, ancora: anchor }),

  createDocument: (path: string, content: string) => request('criar', { p: path, m: content }),

  onChange: (handler: (file: LoadedFile) => void) => onHostEvent('mudou', (file) => handler(toLoadedFile(file))),
  onSaved: (handler: (isSaved: boolean) => void) => onHostEvent('salvo', handler),
  onFilesChange: (handler: () => void) => onHostEvent('arquivos', handler),
  onGoTo: (handler: (anchor: string) => void) => onHostEvent('ir', handler),

  /** antes de salvar, o VS Code espera a página entregar o que ainda não mandou */
  onBeforeSave: (deliver: () => Promise<void>) =>
    onHostEvent('entregar', async () => {
      await deliver()
      request('entregue')
    }),
}
