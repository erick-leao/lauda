// O HTML da aba: a página do Lauda, montada em dist/page, com o que ela precisa saber ao abrir.
import * as vscode from 'vscode'
import type { PageSetup } from '@/services/vscode/messages'

const escapeAttribute = (text: string) =>
  text.replace(/[&"<>]/g, (c) => ({ '&': '&amp;', '"': '&quot;', '<': '&lt;', '>': '&gt;' })[c]!)

export function pageHtml(webview: vscode.Webview, extension: vscode.Uri, setup: PageSetup) {
  const fileUrl = (name: string) => webview.asWebviewUri(vscode.Uri.joinPath(extension, 'dist/page', name))
  const source = webview.cspSource
  // só roda o código do Lauda, e a única coisa que vem de fora são as imagens que o documento aponta
  const policy = [
    "default-src 'none'",
    `script-src ${source}`,
    `style-src ${source} 'unsafe-inline'`,
    `font-src ${source}`,
    `img-src ${source} data: blob: https: http:`,
  ].join('; ')
  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta http-equiv="Content-Security-Policy" content="${policy}" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="lauda" content="${escapeAttribute(JSON.stringify(setup))}" />
    <link rel="stylesheet" href="${fileUrl('lauda.css')}" />
    <title>Lauda</title>
  </head>
  <body>
    <div id="raiz"></div>
    <script type="module" src="${fileUrl('lauda.js')}"></script>
  </body>
</html>`
}
