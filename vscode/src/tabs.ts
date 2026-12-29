// As abas do VS Code: qual editor mostra cada arquivo, e a troca de um pelo outro na mesma aba.
import * as vscode from 'vscode'

export const LAUDA = 'lauda.editor'
export const TEXT = 'default'

const RENAME_TIMEOUT = 3000
const RENAME_STEP = 50

type TabInput = { uri?: vscode.Uri; viewType?: string } | undefined

const uriOf = (tab?: vscode.Tab) => (tab?.input as TabInput)?.uri
const viewTypeOf = (tab: vscode.Tab) => (tab.input as TabInput)?.viewType ?? TEXT
const isSame = (a?: vscode.Uri, b?: vscode.Uri) => !!a && !!b && a.toString() === b.toString()

export const activeUri = () => uriOf(vscode.window.tabGroups.activeTabGroup.activeTab)

const show = (uri: vscode.Uri, viewType: string, options?: vscode.TextDocumentShowOptions) =>
  vscode.commands.executeCommand('vscode.openWith', uri, viewType, options)

const activeTab = () => vscode.window.tabGroups.activeTabGroup.activeTab

/** mostra o arquivo no editor pedido; se ele já está na aba ativa com outro editor, troca na mesma aba */
export async function switchEditor(uri: vscode.Uri, viewType: string) {
  const before = activeTab()
  if (!before || !isSame(uriOf(before), uri) || viewTypeOf(before) === viewType) return show(uri, viewType)
  // o comando do próprio VS Code troca sem perguntar se é para salvar: o texto continua aberto
  await vscode.commands.executeCommand('reopenActiveEditorWith', viewType).then(undefined, () => {})
  const after = activeTab()
  if (after && isSame(uriOf(after), uri) && viewTypeOf(after) === viewType) return
  // uma versão que não tem esse comando: abre ao lado e fecha a de antes
  await show(uri, viewType)
  await vscode.window.tabGroups.close(before)
}

/** uma aba com um arquivo, e onde ela está */
interface FileTab {
  uri: vscode.Uri
  viewType: string
  viewColumn: vscode.ViewColumn
}

type Rename = vscode.FileRenameEvent['files'][number]

/** o endereço novo de um arquivo que mudou, ele mesmo ou uma pasta acima dele */
function movedUri(uri: vscode.Uri, files: readonly Rename[]) {
  const file = files.find(({ oldUri }) => isSame(uri, oldUri) || uri.toString().startsWith(oldUri.toString() + '/'))
  return file && file.newUri.with({ path: file.newUri.path + uri.path.slice(file.oldUri.path.length) })
}

/** espera o VS Code trocar a aba do Lauda pela de texto, o que ele faz um pouco depois do aviso */
async function isNowText({ uri, viewColumn }: FileTab) {
  for (let waited = 0; waited < RENAME_TIMEOUT; waited += RENAME_STEP) {
    const tabs = vscode.window.tabGroups.all.find((group) => group.viewColumn === viewColumn)?.tabs ?? []
    const tab = tabs.find((one) => isSame(uriOf(one), uri))
    if (tab) return viewTypeOf(tab) === TEXT
    await new Promise((resolve) => setTimeout(resolve, RENAME_STEP))
  }
  return false
}

/** ao renomear ou mover um arquivo, o VS Code o reabre no editor de texto: quem estava no Lauda volta para ele */
export function stayAfterRename(collect: (uri: vscode.Uri) => Promise<void>): vscode.Disposable {
  /** as abas do Lauda que mudam de endereço e as que estão na frente em cada grupo, já com o endereço novo */
  let moving: FileTab[] = []
  let inFront: FileTab[] = []

  function remember({ files, waitUntil }: vscode.FileWillRenameEvent) {
    const { all, activeTabGroup } = vscode.window.tabGroups
    const leaving: Promise<void>[] = []
    moving = []
    inFront = []
    // o grupo ativo por último, para continuar ativo quando tudo voltar
    for (const group of [...all].sort((a, b) => +(a === activeTabGroup) - +(b === activeTabGroup))) {
      for (const tab of group.tabs) {
        const uri = uriOf(tab)
        if (!uri) continue
        const moved = movedUri(uri, files)
        const after = { uri: moved ?? uri, viewType: viewTypeOf(tab), viewColumn: group.viewColumn }
        if (moved && after.viewType === LAUDA) {
          moving.push(after)
          leaving.push(collect(uri))
        }
        if (tab.isActive) inFront.push(after)
      }
    }
    waitUntil(Promise.all(leaving))
  }

  async function bringBack() {
    const [tabs, front] = [moving, inFront]
    let hasChanged = false
    for (const tab of tabs) {
      if (!(await isNowText(tab))) continue
      hasChanged = true
      await show(tab.uri, TEXT, { viewColumn: tab.viewColumn, preview: false })
      await switchEditor(tab.uri, LAUDA)
    }
    if (!hasChanged) return
    for (const { uri, viewType, viewColumn } of front) await show(uri, viewType, { viewColumn, preview: false })
  }

  return vscode.Disposable.from(
    vscode.workspace.onWillRenameFiles(remember),
    vscode.workspace.onDidRenameFiles(() => bringBack()),
  )
}
