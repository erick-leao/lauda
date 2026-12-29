// Lê e escreve o ZIP. Tudo o que veio volta: também os arquivos que o Lauda não mostra, as datas e as permissões.
import {
  BlobReader,
  BlobWriter,
  configure,
  ZipReader,
  ZipWriter,
  type Entry,
} from '@zip.js/zip.js/lib/zip-core-native.js'
import type { StoredFile } from './database'
import { CommandError } from './errors'
import { imageTypeOf } from './images'

// a própria página faz o trabalho: a política de segurança dela não aceita programas criados na hora
configure({ useWebWorkers: false })

export type ZipItem = Pick<StoredFile, 'path' | 'content' | 'modifiedAt' | 'attributes'>

const MAX_BYTES = 1024 ** 3

/** os bytes 128 a 255 na tabela do DOS que o Windows usa em português e em outras línguas da Europa Ocidental */
const CP850 =
  'ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜø£Ø×ƒáíóúñÑªº¿®¬½¼¡«»░▒▓│┤ÁÂÀ©╣║╗╝¢¥┐└┴┬├─┼ãÃ╚╔╩╦╠═╬¤ðÐÊËÈıÍÎÏ┘┌█▄¦Ì▀ÓßÔÒõÕµþÞÚÛÙýÝ¯´\u00ad±‗¾¶§÷¸°¨·¹³²■\u00a0'

/** o ZIP nem sempre diz em que tabela estão os nomes: o Mac usa UTF-8 sem avisar, e o Windows usa a do DOS */
export function decodeName(bytes: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return [...bytes].map((byte) => (byte < 128 ? String.fromCharCode(byte) : CP850[byte - 128])).join('')
  }
}

/** o caminho a partir da raiz do ZIP, sem nada que aponte para fora dele */
export const cleanPath = (name: string) =>
  name
    .replace(/\\/g, '/')
    .split('/')
    .filter((part) => part && part !== '.' && part !== '..')
    .join('/')
    .normalize('NFC')

/** o que o Mac põe no ZIP para si mesmo */
const isMacLeftover = (path: string) => /^__MACOSX(\/|$)/.test(path)

/** a pasta que envolve tudo, com "/" no fim; vazio se há algo fora dela */
export function commonFolder(items: Pick<ZipItem, 'path' | 'content'>[]): string {
  const [first] = items
  if (!first) return ''
  const folder = first.path.split('/')[0]
  const isInside = ({ path, content }: Pick<ZipItem, 'path' | 'content'>) =>
    path.startsWith(folder + '/') || (path === folder && content === null)
  return items.every(isInside) ? folder + '/' : ''
}

async function readEntries(reader: ZipReader<Blob>) {
  try {
    // um nome que aponta para fora da pasta não estraga o resto: cleanPath() o conserta
    return await reader.getEntries({ filenameValidation: 'tolerant' })
  } catch {
    throw new CommandError('não é um arquivo ZIP, ou está danificado')
  }
}

async function readContent(entry: Entry, path: string): Promise<Blob | null> {
  if (entry.directory) return null
  try {
    return await entry.getData(new BlobWriter(imageTypeOf(path) ?? ''), { checkSignature: true })
  } catch {
    throw new CommandError('não é um arquivo ZIP, ou está danificado')
  }
}

export async function readZip(zip: Blob): Promise<{ prefix: string; items: ZipItem[] }> {
  const entries = await readEntries(new ZipReader(new BlobReader(zip)))
  if (entries.some((entry) => entry.encrypted)) throw new CommandError('o ZIP tem senha')
  if (entries.reduce((total, entry) => total + entry.uncompressedSize, 0) > MAX_BYTES)
    throw new CommandError('o que está no ZIP passa de 1 GB')

  const items = new Map<string, ZipItem>()
  for (const entry of entries) {
    const path = cleanPath(entry.filenameUTF8 ? entry.filename : decodeName(entry.rawFilename))
    if (!path || isMacLeftover(path)) continue
    items.set(path, {
      path,
      content: await readContent(entry, path),
      modifiedAt: entry.lastModDate.getTime(),
      attributes: { external: entry.externalFileAttributes, madeBy: entry.versionMadeBy },
    })
  }

  const all = [...items.values()]
  const prefix = commonFolder(all)
  if (!prefix) return { prefix, items: all }
  return {
    prefix,
    items: all
      .filter(({ path }) => path.startsWith(prefix))
      .map((item) => ({ ...item, path: item.path.slice(prefix.length) })),
  }
}

/** fotos e afins já vêm comprimidos: apertar de novo só gasta tempo */
const isCompressed = (path: string) =>
  /\.(png|jpe?g|gif|webp|avif|zip|gz|7z|mp[34]|mov|pdf|docx|xlsx|pptx)$/i.test(path)

export async function writeZip(prefix: string, items: ZipItem[]): Promise<Blob> {
  const writer = new ZipWriter(new BlobWriter('application/zip'))
  for (const { path, content, modifiedAt, attributes } of items)
    await writer.add(prefix + path, content ? new BlobReader(content) : undefined, {
      directory: !content,
      lastModDate: new Date(modifiedAt),
      ...(isCompressed(path) && { level: 0 }),
      ...(attributes && { externalFileAttributes: attributes.external, versionMadeBy: attributes.madeBy }),
    })
  return writer.close()
}
