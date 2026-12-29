// Os cadernos da versão de navegador: entram por um ZIP, ficam no navegador da pessoa e saem em outro ZIP.
import { messageOf } from '@/services/browser/errors'
import { downloadFile, pickFile } from '@/services/browser/files'
import type { Notebook } from '@/services/browser/notebooks'

export type { Notebook }

/** só carrega quando é usado: o programa de computador não precisa disto */
const load = () => import('@/services/browser/notebooks')

/** a interface recebe a recusa como texto, igual à dos outros comandos */
async function attempt<T>(work: (notebooks: Awaited<ReturnType<typeof load>>) => Promise<T>): Promise<T> {
  try {
    return await work(await load())
  } catch (error) {
    throw messageOf(error)
  }
}

export const isZip = (file: File) => /\.zip$/i.test(file.name) || /^application\/(x-)?zip/.test(file.type)

export const notebooksService = {
  chooseZip: () => pickFile('.zip,application/zip'),
  list: () => attempt((notebooks) => notebooks.listNotebooks()),
  /** guarda o que está no ZIP e devolve o caderno, pronto para abrir */
  importZip: (file: File) => attempt((notebooks) => notebooks.importZip(file.name, file)),
  create: (name: string) => attempt((notebooks) => notebooks.createNotebook(name)),
  download: (name: string) =>
    attempt(async (notebooks) => {
      const { zip, confirm } = await notebooks.exportZip(name)
      downloadFile(name + '.zip', zip)
      await confirm()
    }),
  remove: (name: string) => attempt((notebooks) => notebooks.removeNotebook(name)),
  onChange: async (listener: () => void) => (await load()).onNotebooksChange(listener),
}
