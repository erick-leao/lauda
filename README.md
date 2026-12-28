<p align="center"><img src="src-tauri/icons/icon.png" width="112" alt=""></p>
<h1 align="center">Lauda</h1>
<p align="center">Editor de Markdown para Windows, Mac e Linux, leve e sem instalação.</p>

> **Em desenvolvimento.** Ainda não há versão estável para baixar. Faça uma cópia da sua pasta antes de testar.

![Editor de diagramas do Lauda](docs/diagrama.png)

## O que já faz

- Edita o texto já formatado, direto no código ou com os dois lado a lado.
- Abre uma pasta inteira, com links entre os documentos, busca, sumário e "citado em".
- O nome da pasta abre a página dela: `pasta/index.md`, `pasta/pasta.md` ou `pasta.md` ao lado.
- Salva sozinho e muda no arquivo só o trecho editado. Se o arquivo mudou em outro programa, guarda as duas versões.
- Tabelas, imagens, listas de tarefas, avisos, notas de rodapé, fórmulas em LaTeX e seções recolhíveis.
- Diagramas Mermaid editados no próprio desenho: arrastar para ligar, trocar formas, agrupar.
- Tema claro e escuro e três estilos de leitura.

Os documentos ficam na sua pasta, em `.md` comum. O Lauda não envia nada para a internet; só imagens que o próprio documento aponta na web são baixadas para aparecer no texto.

## Rodar a partir do código

Precisa de [Node 22](https://nodejs.org), [Rust](https://rustup.rs) e dos [pré-requisitos do Tauri](https://v2.tauri.app/start/prerequisites/).

```sh
npm install
npm run tauri -- build --no-bundle
```

O programa sai em `src-tauri/target/release/`. No Mac, troque `--no-bundle` por `--bundles app` para montar o `Lauda.app`. Ele usa o navegador que já vem no sistema: WebView2 no Windows, WebKit no Mac (macOS 13 ou mais novo) e WebKitGTK 4.1 no Linux.

## Testes

```sh
npm run teste                                        # junção das edições com o arquivo original
npm run montar && cargo test --manifest-path src-tauri/Cargo.toml   # leitura e gravação
npm run teste:app                                    # abre o app e usa de verdade
```

O último abre o app e usa o teclado e o mouse. No Linux precisa de `webkit2gtk-driver` e `xvfb`. No Mac, monte antes com `npm run tauri -- build --bundles app --features teste`; no Windows, com `npm run tauri -- build --no-bundle --config src-tauri/tauri.teste-windows.json`. Essas montagens são só para teste.

## Como o código está dividido

| Pasta | O que tem |
| --- | --- |
| `interface/telas` | A marcação das telas |
| `interface/js` | `principal.js` (editor), `diagrama.js` (editor de diagramas), `markdown.js` (lê e escreve Markdown), `juntar.js` (muda só o trecho editado), `app.js` (arquivos e janela) |
| `interface/estilos` | Os estilos |
| `src-tauri` | A parte nativa: abre, lista e grava os arquivos (`arquivos.rs`) e a barra de menus do Mac (`mac.rs`) |
| `ferramentas/montar.js` | Junta a interface em `dist/` |

## Bibliotecas

[Tauri](https://tauri.app), [Mermaid](https://mermaid.js.org), [KaTeX](https://katex.org) e [Preact](https://preactjs.com). Fontes Newsreader, Inter, JetBrains Mono e STIX Two Math. As licenças estão em [LICENCAS-DE-TERCEIROS.md](LICENCAS-DE-TERCEIROS.md).

## Licença

Copyright © 2026 [Erick Leão](https://github.com/erick-leao). O Lauda é software livre, sob a [GPL 3.0](LICENSE): você pode usar, estudar, modificar e distribuir. Quem distribuir uma versão modificada precisa entregar o código dela com a mesma licença. O programa vem sem garantia.
