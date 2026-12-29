// Um documento aberto no Lauda, numa aba. Quem manda no texto é o VS Code: a página pede mudanças, e o que mudar por
// outro caminho (desfazer, outro editor, outro programa) volta para ela.
import * as vscode from 'vscode'
import type { HostDocument, HostEvent, HostReply, PageRequest } from '@/services/vscode/messages'
import { CHANGED, CommandError, messageOf } from './errors'
import type { Folder } from './folder'
import { plain, smallestChange, withLineEnding } from './text-edit'

/** o VS Code espera pouco mais que isto por quem quer mexer no texto antes de salvar */
const DELIVERY_TIMEOUT = 1200
const FILES_PAUSE = 400

export interface SessionTools {
  /** abre um documento da pasta no Lauda, no título pedido */
  open: (uri: vscode.Uri, anchor?: string) => Thenable<unknown>
  remember: (key: string, value: unknown) => void
}

export class Session {
  private readonly disposables: vscode.Disposable[] = []
  /** o texto que a página tem, e a versão do documento em que ele é este */
  private known: string
  private version: number
  /** uma mudança da página está entrando: o que mudar junto é avisado depois da resposta */
  private isApplying = false
  private wasDirty: boolean
  private deliveries: (() => void)[] = []
  private filesTimer: ReturnType<typeof setTimeout> | undefined

  constructor(
    private readonly document: vscode.TextDocument,
    private readonly folder: Folder,
    private readonly panel: vscode.WebviewPanel,
    private readonly root: string,
    private readonly tools: SessionTools,
  ) {
    this.known = plain(document.getText())
    this.version = document.version
    this.wasDirty = document.isDirty
    this.disposables.push(
      panel.webview.onDidReceiveMessage((message: PageRequest) => this.answer(message)),
      vscode.workspace.onDidChangeTextDocument((e) => {
        if (e.document === document) this.onDocumentChange()
      }),
      vscode.workspace.onDidSaveTextDocument((saved) => {
        if (saved === document) this.tellSaved()
      }),
      vscode.workspace.onWillSaveTextDocument((e) => {
        if (e.document === document) e.waitUntil(this.collect())
      }),
      folder.watch(document.uri, () => this.tellFiles()),
    )
  }

  dispose() {
    clearTimeout(this.filesTimer)
    this.deliver()
    this.disposables.forEach((disposable) => disposable.dispose())
  }

  goTo(anchor: string) {
    this.tell({ event: 'ir', value: anchor })
  }

  // ---- a conversa com a página

  private tell(event: HostEvent) {
    this.panel.webview.postMessage(event)
  }

  private async answer({ id, command, args }: PageRequest) {
    let reply: HostReply
    try {
      const run = this.commands[command as keyof typeof this.commands]
      if (!run) throw new CommandError('comando desconhecido')
      reply = { id, result: await run(args as never) }
    } catch (error) {
      reply = { id, error: messageOf(error) }
    }
    this.panel.webview.postMessage(reply)
    this.tellNews()
    this.tellSaved()
  }

  private onDocumentChange() {
    // a mudança que a própria página pediu
    if (plain(this.document.getText()) === this.known) this.version = this.document.version
    if (!this.isApplying) this.tellNews()
    // desfazer até o que está no disco também deixa o arquivo limpo
    if (this.wasDirty !== this.document.isDirty) this.tellSaved()
  }

  /** se o documento não é mais o que a página tem, manda o de agora */
  private tellNews() {
    if (this.isApplying || plain(this.document.getText()) === this.known) return
    this.tell({ event: 'mudou', value: this.current() })
  }

  private tellSaved() {
    this.wasDirty = this.document.isDirty
    this.tell({ event: 'salvo', value: !this.wasDirty })
  }

  private tellFiles() {
    clearTimeout(this.filesTimer)
    this.filesTimer = setTimeout(() => this.tell({ event: 'arquivos', value: null }), FILES_PAUSE)
  }

  /** o documento como está agora, que passa a ser o que a página tem */
  private current(): HostDocument {
    const text = this.document.getText()
    this.known = plain(text)
    this.version = this.document.version
    return { p: this.folder.path, m: text, mt: String(this.version), ro: false }
  }

  // ---- antes de salvar ou de sair da aba, a página entrega o que ainda não mandou

  /** termina quando o que foi escrito na página já está no documento */
  collect() {
    const delivered = new Promise<void>((resolve) => this.deliveries.push(resolve))
    this.tell({ event: 'entregar', value: null })
    return Promise.race([delivered, new Promise<void>((resolve) => setTimeout(resolve, DELIVERY_TIMEOUT))])
  }

  private deliver() {
    this.deliveries.forEach((resolve) => resolve())
    this.deliveries = []
  }

  // ---- o texto

  private async write(text: string, seen: string) {
    const { document } = this
    if (seen !== String(document.version)) throw CHANGED
    const before = document.getText()
    const change = smallestChange(before, withLineEnding(text, document.eol === vscode.EndOfLine.CRLF ? '\r\n' : '\n'))
    if (!change) return seen

    const previous = this.known
    this.known = plain(text)
    this.isApplying = true
    try {
      const edit = new vscode.WorkspaceEdit()
      const range = new vscode.Range(document.positionAt(change.start), document.positionAt(change.end))
      edit.replace(document.uri, range, change.text)
      if (!(await vscode.workspace.applyEdit(edit))) {
        this.known = previous
        throw seen === String(document.version) ? new CommandError('o VS Code não aceitou a mudança') : CHANGED
      }
    } finally {
      this.isApplying = false
    }
    return String(this.version)
  }

  private async travel(command: 'undo' | 'redo') {
    await vscode.commands.executeCommand(command)
    return this.current()
  }

  private async show(path: string, anchor?: string) {
    if (!(await this.folder.exists(path))) return false
    const uri = this.folder.uriOf(path)
    if (/\.(md|markdown)$/i.test(path)) await this.tools.open(uri, anchor)
    else await vscode.commands.executeCommand('vscode.open', uri)
    return true
  }

  /** os pedidos da página. Os cinco primeiros são os do programa em Rust, com os mesmos nomes e respostas */
  private readonly commands = {
    abrir: () => ({
      raiz: this.root,
      nome: this.folder.name,
      sel: this.folder.path,
      docs: [this.current()],
      imagens: [],
      vazias: [],
      cortado: false,
    }),
    listar: async () => {
      const { others, images, isTruncated } = await this.folder.list(this.document.uri)
      const docs = [{ p: this.folder.path, mt: String(this.version) }, ...others]
      return { docs, imagens: images, vazias: [], cortado: isTruncated }
    },
    ler: ({ p }: { p: string }) => (p === this.folder.path ? this.current() : this.folder.read(p)),
    gravar: ({ p, m, visto }: { p: string; m: string; visto: string }) => {
      if (p !== this.folder.path) throw new CommandError('só o documento aberto pode ser mudado')
      return this.write(m, visto)
    },
    gravar_imagem: ({ p, dados }: { p: string; dados: Uint8Array }) => this.folder.create(p, dados),
    criar: async ({ p, m }: { p: string; m: string }) => {
      await this.folder.create(p, new TextEncoder().encode(m))
      await this.show(p)
    },
    desfazer: () => this.travel('undo'),
    refazer: () => this.travel('redo'),
    mostrar: ({ p, ancora }: { p: string; ancora?: string }) => this.show(p, ancora),
    site: async ({ url }: { url: string }) => {
      if (/^(https?|mailto):/i.test(url)) await vscode.env.openExternal(vscode.Uri.parse(url, true))
    },
    lembrar: ({ chave, valor }: { chave: string; valor: unknown }) => this.tools.remember(chave, valor),
    entregue: () => this.deliver(),
  }
}
