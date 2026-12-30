# Lançar

**Nada aqui é publicado por um agente.** O agente prepara e confere; quem publica é o Erick, quando há uma versão estável.

## Versão nova

1. Troque o número em `package.json`, `src-tauri/tauri.conf.json` e `src-tauri/Cargo.toml`. Os arquivos de trava mudam junto: rode `npm install` e `cargo check --manifest-path src-tauri/Cargo.toml`.
2. Com tudo na `main` e o "Testar" verde, rode o workflow **Lançar** à mão: ele monta os arquivos e não publica nada.
3. O Erick cria o release com a tag `vX.Y.Z`, primeiro como pré-lançamento. A tag faz o **Lançar** montar tudo de novo e pôr os arquivos no release: `Lauda-windows.exe`, `Lauda-mac.dmg`, `Lauda-linux.AppImage`, `Lauda-linux.deb` e `Lauda-vscode.vsix`.
4. Espere os cinco arquivos, baixe e confira. O do Mac pode demorar na fila do GitHub, e sem ele o link do README quebra, como na 0.2.0. Só depois o Erick tira a marca de pré-lançamento.

- Os links do README usam `releases/latest`, que ignora pré-lançamentos. Não mude o nome dos arquivos.
- Se a tag chegar antes do release, o workflow cria um rascunho.
- Assim que o release sair, confira se ele está mesmo como pré-lançamento. A 0.3.0 saiu sem a marca, mesmo com o link que já a traz, e os botões de baixar do README deram 404 até o Erick marcar.
- As notas vêm em inglês e depois em português: novidades, melhorias e correções, e o que é bom saber. Só entra o que muda para quem já usa a versão anterior: um erro que nasceu e morreu entre as duas fica de fora.

## Imagem do Docker

- O workflow **Imagem do Docker** publica em `ghcr.io/erick-leao/lauda` quando um release é publicado, inclusive como pré-lançamento. Rodado à mão, só ensaia.
- A primeira imagem saiu com a 0.2.0, e o pacote é público: qualquer pessoa baixa sem entrar no GitHub.

## Microsoft Store

- Na loja o app se chama **Lauda Markdown**, porque "Lauda" já estava ocupado. A identidade fica em `src-tauri/loja/identidade.json` e não muda.
- O workflow **Loja** monta o `Lauda.msix` com `ferramentas/loja.js`, instala, abre e passa pelo verificador da Microsoft. O envio é feito à mão, no Partner Center.
- A loja recusa versão que começa com 0. O `loja.js` soma 1 ao primeiro número: 0.1.0 vira 1.1.0.0.

## Extensão do VS Code

- A versão fica em `vscode/package.json`, separada da do app. `npm run montar:vscode && npm run pacote:vscode` monta `saida/lauda-vscode-X.Y.Z.vsix`; o "Testar" também guarda esse arquivo em cada execução.
- Na loja, o publicador é o **LionTech** (`liontech`), o mesmo nome da Microsoft Store. Não troque o `publisher` nem o `name` do `package.json`: viraria outra extensão, sem os ajustes de quem já usa.
- Para publicar, com o ok do Erick, rode o workflow **Extensão do VS Code** na `main` com "publicar" marcado. Sem marcar, ele só ensaia. Não há senha: a loja confia no arquivo `extensao.yml` deste repositório, por uma regra de Trusted Publishing na página do publicador. Se o arquivo mudar de nome, a regra muda junto.
- Depois do envio, a loja verifica o pacote ("Verifying" na página do publicador). Na 0.1.0 levou uns 10 minutos, e até lá a página da extensão dava erro 404.
- Se a extensão mudou desde a última publicada, suba a versão dela e o `vscode/CHANGELOG.md` junto com a versão do app, porque o release também leva o `.vsix`. É obrigatório antes de publicar: a loja não aceita a mesma versão duas vezes, nem um nome que outra extensão já usa.
- Quem usa Cursor, VSCodium e parecidos baixa do Open VSX, que é outro cadastro.

## Fotos do README

`node ferramentas/fotos.js pt` e `node ferramentas/fotos.js en`, no Linux, com o app montado na hora. Um app antigo já pôs o logo velho nas fotos. As da extensão saem de `node ferramentas/fotos-vscode.js pt` (e `en`), com o pacote montado na hora.
