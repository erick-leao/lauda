// O Lauda dentro do VS Code: um editor a mais para os arquivos .md, que a pessoa escolhe quando quer.
import * as vscode from 'vscode'
import { Folder } from './folder'
import { pageHtml } from './page'
import { Session } from './session'

const EDITOR = 'lauda.editor'
/** onde fica o que o Lauda lembra, como o estilo de leitura */
const PREFERENCES = 'lauda'

/** o idioma escolhido nos ajustes ou, sem escolha, o do VS Code */
function language() {
  const chosen = vscode.workspace.getConfiguration('lauda').get('language', 'auto')
  return chosen === 'auto' ? vscode.env.language : chosen
}

class LaudaEditor implements vscode.CustomTextEditorProvider {
  /** as abas abertas de cada documento */
  private readonly sessions = new Map<string, Set<Session>>()
  /** o título em que um documento que ainda vai abrir deve parar */
  private readonly anchors = new Map<string, string>()

  constructor(private readonly context: vscode.ExtensionContext) {}

  resolveCustomTextEditor(document: vscode.TextDocument, panel: vscode.WebviewPanel) {
    const { extensionUri, globalState } = this.context
    const folder = new Folder(document.uri)
    const key = document.uri.toString()
    const { webview } = panel
    webview.options = {
      enableScripts: true,
      localResourceRoots: [vscode.Uri.joinPath(extensionUri, 'dist/page'), folder.root],
    }

    const root = webview.asWebviewUri(folder.root).toString().replace(/\/$/, '')
    const session = new Session(document, folder, panel, root, { open: this.open, remember: this.remember })
    const open = this.sessions.get(key) ?? new Set()
    this.sessions.set(key, open.add(session))
    panel.onDidDispose(() => {
      open.delete(session)
      session.dispose()
    })

    webview.html = pageHtml(webview, extensionUri, {
      language: language(),
      preferences: globalState.get(PREFERENCES, {}),
      path: folder.path,
      root,
      anchor: this.anchors.get(key),
    })
    this.anchors.delete(key)
  }

  open = async (uri: vscode.Uri, anchor?: string) => {
    const key = uri.toString()
    const [session] = this.sessions.get(key) ?? []
    if (anchor && !session) this.anchors.set(key, anchor)
    await vscode.commands.executeCommand('vscode.openWith', uri, EDITOR)
    if (anchor) session?.goTo(anchor)
  }

  private remember = (key: string, value: unknown) => {
    const { globalState } = this.context
    globalState.update(PREFERENCES, { ...globalState.get<object>(PREFERENCES), [key]: value })
  }
}

type TabInput = { uri?: vscode.Uri; viewType?: string } | undefined

/** troca o editor do arquivo na mesma aba, em vez de deixar as duas abertas */
async function switchEditor(uri: vscode.Uri, viewType: string) {
  const before = vscode.window.tabGroups.activeTabGroup.activeTab
  const input = before?.input as TabInput
  await vscode.commands.executeCommand('vscode.openWith', uri, viewType)
  const isOther = (input?.viewType ?? 'default') !== viewType
  if (before && isOther && input?.uri?.toString() === uri.toString()) await vscode.window.tabGroups.close(before)
}

/** o arquivo clicado na lista ou, sem ele, o da aba ativa */
const chosen = (uri?: vscode.Uri) => uri ?? (vscode.window.tabGroups.activeTabGroup.activeTab?.input as TabInput)?.uri

export function activate(context: vscode.ExtensionContext) {
  const editor = new LaudaEditor(context)
  const command = (name: string, viewType: string) =>
    vscode.commands.registerCommand(name, (clicked?: vscode.Uri) => {
      const uri = chosen(clicked)
      if (uri) return switchEditor(uri, viewType)
    })
  context.subscriptions.push(
    vscode.window.registerCustomEditorProvider(EDITOR, editor, {
      // sair da aba não pode jogar fora o que está na página
      webviewOptions: { retainContextWhenHidden: true, enableFindWidget: true },
      supportsMultipleEditorsPerDocument: true,
    }),
    command('lauda.open', EDITOR),
    command('lauda.openText', 'default'),
  )
}
