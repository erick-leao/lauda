// A pasta em que o documento está: a do projeto aberto no VS Code ou, sem projeto, a do próprio arquivo.
import * as vscode from 'vscode'
import type { HostDocument } from '@/services/vscode/messages'
import { CommandError, EXISTS } from './errors'

const DOCUMENTS = '**/*.{md,markdown}'
const IMAGES = '**/*.{png,jpg,jpeg,gif,webp,svg,avif}'
const IGNORED = '**/node_modules/**'
/** num projeto muito grande, só uma parte entra nos links e no "Citado em" */
const MAX_FILES = 500

const isSameFile = (a: vscode.Uri, b: vscode.Uri) => a.toString() === b.toString()

export class Folder {
  readonly root: vscode.Uri
  /** o caminho do documento a partir da pasta, sempre com "/" */
  readonly path: string
  private readonly project: vscode.WorkspaceFolder | undefined

  constructor(document: vscode.Uri) {
    this.project = vscode.workspace.getWorkspaceFolder(document)
    this.root = this.project?.uri ?? vscode.Uri.joinPath(document, '..')
    this.path = this.pathOf(document)
  }

  get name() {
    return this.project?.name ?? this.root.path.split('/').pop() ?? ''
  }

  pathOf = (uri: vscode.Uri) => uri.path.slice(this.root.path.replace(/\/$/, '').length + 1)

  /** o arquivo de um caminho que veio da página, que nunca sai da pasta */
  uriOf(path: string) {
    if (path.split(/[\\/]/).includes('..')) throw new CommandError('caminho fora da pasta')
    return vscode.Uri.joinPath(this.root, path)
  }

  private async find(pattern: string) {
    if (!this.project) return []
    return vscode.workspace.findFiles(new vscode.RelativePattern(this.project, pattern), IGNORED, MAX_FILES + 1)
  }

  /** os outros documentos e as imagens da pasta; o documento aberto é de quem chama */
  async list(current: vscode.Uri) {
    const [documents, images] = await Promise.all([this.find(DOCUMENTS), this.find(IMAGES)])
    const others = documents.slice(0, MAX_FILES).filter((uri) => !isSameFile(uri, current))
    const listed = await Promise.all(
      others.map(async (uri) => ({ p: this.pathOf(uri), mt: await this.versionOf(uri).catch(() => '') })),
    )
    return {
      others: listed.filter(({ mt }) => mt),
      images: images.map(this.pathOf),
      isTruncated: documents.length > MAX_FILES,
    }
  }

  private async versionOf(uri: vscode.Uri) {
    const { mtime, size } = await vscode.workspace.fs.stat(uri)
    return `${mtime}-${size}`
  }

  async read(path: string): Promise<HostDocument> {
    const uri = this.uriOf(path)
    const bytes = await vscode.workspace.fs.readFile(uri)
    return { p: path, m: new TextDecoder().decode(bytes), mt: await this.versionOf(uri), ro: true }
  }

  async exists(path: string) {
    return vscode.workspace.fs.stat(this.uriOf(path)).then(
      () => true,
      () => false,
    )
  }

  /** grava um arquivo novo; nunca por cima de outro */
  async create(path: string, bytes: Uint8Array) {
    if (await this.exists(path)) throw EXISTS
    await vscode.workspace.fs.writeFile(this.uriOf(path), bytes)
  }

  /** avisa quando outro documento da pasta aparece, muda ou some */
  watch(current: vscode.Uri, onChange: () => void): vscode.Disposable {
    if (!this.project) return new vscode.Disposable(() => {})
    const watcher = vscode.workspace.createFileSystemWatcher(new vscode.RelativePattern(this.project, DOCUMENTS))
    const announce = (uri: vscode.Uri) => {
      if (!isSameFile(uri, current)) onChange()
    }
    watcher.onDidCreate(announce)
    watcher.onDidChange(announce)
    watcher.onDidDelete(announce)
    return watcher
  }
}
