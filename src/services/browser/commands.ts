// Os comandos que a interface pede ao programa em Rust (src-tauri/src/main.rs), aqui sobre os cadernos do navegador:
// mesmos nomes, mesmas respostas e mesmas recusas. O "caminho" de um caderno é o nome dele.
import { messageOf } from './errors'
import * as notebooks from './notebooks'
import { printPage } from './print'

/** o caderno aberto, de que os outros comandos falam */
let root = ''

const toNative = ({ path, text, version, isReadOnly }: notebooks.NotebookDocument) => ({
  p: path,
  m: text,
  mt: version,
  ro: isReadOnly,
})

const toBytes = (text: string) => new TextEncoder().encode(text).buffer as ArrayBuffer

const titleFrom = (path: string) =>
  path
    .split('/')
    .pop()!
    .replace(/\.\w+$/, '')

const COMMANDS = {
  async abrir({ caminho, novo }: { caminho: string; novo: boolean }) {
    const [name, ...rest] = caminho.split('/')
    const selected = rest.join('/') || null
    if (novo && selected && !(await notebooks.hasFile(name, selected)))
      await notebooks.writeFile(name, selected, toBytes(`# ${titleFrom(selected)}\n`), null)
    const { documents, images, emptyFolders, isTruncated } = await notebooks.openNotebook(name)
    root = name
    return {
      raiz: name,
      nome: name,
      sel: selected,
      docs: documents.map(toNative),
      imagens: images,
      vazias: emptyFolders,
      cortado: isTruncated,
    }
  },
  async listar() {
    const { documents, images, emptyFolders, isTruncated } = await notebooks.listFiles(root)
    const docs = documents.map(({ path, version }) => ({ p: path, mt: version }))
    return { docs, imagens: images, vazias: emptyFolders, cortado: isTruncated }
  },
  ler: async ({ p }: { p: string }) => toNative(await notebooks.readDocument(root, p)),
  gravar: ({ base, p, m, visto }: { base: string; p: string; m: string; visto: string | null }) =>
    notebooks.writeFile(base, p, toBytes(m), visto),
  gravar_imagem: ({ p, dados }: { p: string; dados: number[] }) =>
    notebooks.writeFile(root, p, new Uint8Array(dados).buffer, null),
  criar_pasta: ({ p }: { p: string }) => notebooks.createFolder(root, p),
  mover: ({ base, de, para }: { base: string; de: string; para: string }) => notebooks.moveItem(base, de, para),
  // o navegador não tem Lixeira: aqui apagar é sempre de vez
  apagar: ({ base, p }: { base: string; p: string }) => notebooks.removeItem(base, p),
  // o lugar, o nome e o papel são escolhidos na janela de impressão
  async exportar_pdf() {
    await printPage()
    return ''
  },
}

export async function run(name: string, args: unknown = {}): Promise<unknown> {
  try {
    return await COMMANDS[name as keyof typeof COMMANDS](args as never)
  } catch (error) {
    throw messageOf(error)
  }
}
