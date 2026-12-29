# Lançar

**Nada aqui é publicado por um agente.** O agente prepara e confere; quem publica é o Erick, quando há uma versão estável.

## Versão nova

1. Troque o número em `package.json`, `src-tauri/tauri.conf.json` e `src-tauri/Cargo.toml`. Os arquivos de trava mudam junto: rode `npm install` e `cargo check --manifest-path src-tauri/Cargo.toml`.
2. Com tudo na `main` e o "Testar" verde, rode o workflow **Lançar** à mão: ele monta os arquivos e não publica nada.
3. O Erick cria o release com a tag `vX.Y.Z`, primeiro como pré-lançamento. A tag faz o **Lançar** montar tudo de novo e pôr os arquivos no release: `Lauda-windows.exe`, `Lauda-mac.dmg`, `Lauda-linux.AppImage`, `Lauda-linux.deb` e `Lauda-vscode.vsix`.
4. Baixe e confira os arquivos. Depois o Erick tira a marca de pré-lançamento.

- Os links do README usam `releases/latest`, que ignora pré-lançamentos. Não mude o nome dos arquivos.
- Se a tag chegar antes do release, o workflow cria um rascunho.

## Imagem do Docker

- O workflow **Imagem do Docker** publica em `ghcr.io/erick-leao/lauda` quando um release é publicado, inclusive como pré-lançamento. Rodado à mão, só ensaia.
- Na primeira vez o GitHub cria o pacote como privado. O Erick precisa torná-lo público; só então o README pode ensinar `docker run`.

## Microsoft Store

- Na loja o app se chama **Lauda Markdown**, porque "Lauda" já estava ocupado. A identidade fica em `src-tauri/loja/identidade.json` e não muda.
- O workflow **Loja** monta o `Lauda.msix` com `ferramentas/loja.js`, instala, abre e passa pelo verificador da Microsoft. O envio é feito à mão, no Partner Center.
- A loja recusa versão que começa com 0. O `loja.js` soma 1 ao primeiro número: 0.1.0 vira 1.1.0.0.

## Extensão do VS Code

- A versão fica em `vscode/package.json`, separada da do app. `npm run montar:vscode && npm run pacote:vscode` monta `saida/lauda-vscode-X.Y.Z.vsix`; o "Testar" também guarda esse arquivo em cada execução.
- O publicador é criado pelo Erick em `marketplace.visualstudio.com/manage`, e o ID dele tem de ser o `publisher` do `package.json`, hoje `liontech`. O ID é permanente, e trocar o `publisher` ou o `name` cria outra extensão, sem os ajustes de quem já usa.
- O primeiro envio é à mão, nessa página. Os seguintes saem do workflow **Extensão do VS Code**, com "publicar" marcado, depois de criada lá uma regra de Trusted Publishing para `erick-leao/lauda` e o arquivo `extensao.yml`. Sem marcar, ele só ensaia.
- Suba a versão e o `vscode/CHANGELOG.md` antes: a loja não aceita a mesma versão duas vezes, nem um nome que outra extensão já usa.
- Quem usa Cursor, VSCodium e parecidos baixa do Open VSX, que é outro cadastro.

## Fotos do README

`node ferramentas/fotos.js pt` e `node ferramentas/fotos.js en`, no Linux, com o app montado na hora. Um app antigo já pôs o logo velho nas fotos. As da extensão saem de `node ferramentas/fotos-vscode.js pt` (e `en`), com o pacote montado na hora.
