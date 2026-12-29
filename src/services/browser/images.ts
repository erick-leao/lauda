// As imagens do caderno aberto, com o endereço que o navegador dá a cada uma.

const TYPES: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  avif: 'image/avif',
}

export const imageTypeOf = (path: string): string | undefined => TYPES[path.split('.').pop()!.toLowerCase()]

export interface NotebookImage {
  path: string
  version: string
  read: () => Promise<ArrayBuffer>
}

type Addresses = Map<string, { version: string; url: string }>

/** de cada caderno, as suas: reler um enquanto outro abre não mistura as imagens */
const notebooks = new Map<string, Addresses>()

/** `fullPath` é caderno e caminho, como workspace.service.ts escreve */
export function imageUrl(fullPath: string) {
  const [notebook, ...path] = fullPath.split('/')
  return notebooks.get(notebook)?.get(path.join('/'))?.url ?? ''
}

const release = (addresses: Addresses, kept?: Addresses) => {
  for (const [path, { url }] of addresses) if (kept?.get(path)?.url !== url) URL.revokeObjectURL(url)
}

/** dá um endereço a cada imagem; as que não mudaram ficam com o que já tinham, sem ler de novo */
export async function showImages(notebook: string, images: NotebookImage[]) {
  const before: Addresses = notebooks.get(notebook) ?? new Map()
  const next: Addresses = new Map()
  for (const { path, version, read } of images) {
    const same = before.get(path)
    if (same?.version === version) next.set(path, same)
    else next.set(path, { version, url: URL.createObjectURL(new Blob([await read()], { type: imageTypeOf(path) })) })
  }
  notebooks.set(notebook, next)
  release(before, next)
}

/** libera a memória das imagens dos cadernos que não estão na tela */
export function hideOtherImages(notebook: string) {
  for (const [name, addresses] of notebooks) {
    if (name === notebook) continue
    notebooks.delete(name)
    release(addresses)
  }
}
