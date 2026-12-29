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
  /** caderno e caminho, como workspace.service.ts escreve */
  fullPath: string
  content: Blob
  version: string
}

let addresses = new Map<string, { version: string; url: string }>()

export const imageUrl = (fullPath: string) => addresses.get(fullPath)?.url ?? ''

/** dá um endereço a cada imagem; as que não mudaram ficam com o que já tinham */
export function showImages(images: NotebookImage[]) {
  const before = addresses
  addresses = new Map(
    images.map(({ fullPath, content, version }) => {
      const same = before.get(fullPath)
      return [fullPath, same?.version === version ? same : { version, url: URL.createObjectURL(content) }]
    }),
  )
  for (const [fullPath, { url }] of before) if (addresses.get(fullPath)?.url !== url) URL.revokeObjectURL(url)
}
