import { useDocumentsStore, useFolderStore } from '@/modules/workspace'
import { folderOf, joinPath, nameOf } from '@/utils/path'
import { decodeUrl, escapeParens, safeUrl } from '@/utils/url'
import type { Insertions } from './useInsertions'

const isImage = (file: File) => /^image\//.test(file.type)

/** a pasta, ao lado do documento, em que as imagens novas ficam */
const FOLDER = 'imagens'

/** o endereço digitado, como ele vai para o Markdown */
const urlFrom = (typed: string) => escapeParens(encodeURI(decodeUrl(safeUrl(typed))))

export type Images = ReturnType<typeof useImages>

export function useImages({ insertImage }: Insertions) {
  const documents = useDocumentsStore()
  const folder = useFolderStore()

  /** um nome que ainda não existe na pasta de imagens */
  function freeName(name: string, extension: string) {
    let candidate = `${FOLDER}/${name}${extension}`
    for (let n = 2; documents.images[joinPath(folderOf(documents.path), candidate)]; n++)
      candidate = `${FOLDER}/${name}-${n}${extension}`
    return candidate
  }

  function add(file: File) {
    const [, name, extension] = (file.name || 'imagem.png').match(/^(.*?)(\.\w+)?$/)!
    const relativePath = freeName(name, extension || '.png')
    const path = joinPath(folderOf(documents.path), relativePath)
    documents.images = { ...documents.images, [path]: URL.createObjectURL(file) }
    insertImage(escapeParens(encodeURI(relativePath)), name.replace(/[-_]+/g, ' '))
    folder.saveImage(path, file)
  }

  /** devolve false se nenhum dos arquivos é uma imagem */
  function addFiles(files: Iterable<File>) {
    const images = [...files].filter(isImage)
    images.forEach(add)
    return images.length > 0
  }

  function addFromUrl(typed: string) {
    if (typed) insertImage(urlFrom(typed), nameOf(decodeUrl(typed)).replace(/\.\w+$/, ''))
  }

  return { addFiles, addFromUrl, hasImage: (files: Iterable<File>) => [...files].some(isImage) }
}
