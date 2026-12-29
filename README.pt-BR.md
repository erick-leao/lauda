<p align="center"><img src="src-tauri/icons/icon.png" width="112" alt=""></p>
<h1 align="center">Lauda</h1>
<p align="center">Editor de Markdown para Windows, Mac e Linux, leve e sem instalação.</p>
<p align="center"><a href="README.md">English</a> · <b>Português</b></p>

> **Em desenvolvimento.** Ainda não há versão estável para baixar. Faça uma cópia da sua pasta antes de testar.

<img src="docs/pt/geral.webp" alt="O Lauda com uma pasta aberta: lista de arquivos à esquerda, documento formatado no meio, sumário e links à direita">

## Como fica

<table>
<tr>
<td width="50%" valign="top"><img src="docs/pt/tabela.webp" alt="Tabelas"><br><b>Tabelas</b><br>Passe o mouse na tabela para inserir ou remover linhas e colunas.</td>
<td width="50%" valign="top"><img src="docs/pt/tarefas.webp" alt="Listas de tarefas"><br><b>Listas de tarefas</b><br>Clique na caixinha para marcar, direto no texto.</td>
</tr>
<tr>
<td width="50%" valign="top"><img src="docs/pt/codigo.webp" alt="Blocos de código"><br><b>Blocos de código</b><br>Cores por linguagem e um botão para copiar.</td>
<td width="50%" valign="top"><img src="docs/pt/imagem.webp" alt="Imagens"><br><b>Imagens</b><br>Cole ou arraste uma imagem e ela fica guardada na sua pasta.</td>
</tr>
<tr>
<td width="50%" valign="top"><img src="docs/pt/desenho.webp" alt="Diagramas Mermaid"><br><b>Diagramas Mermaid</b><br>Desenhados dentro do documento. Clique em um para editar.</td>
<td width="50%" valign="top"><img src="docs/pt/formulas.webp" alt="Fórmulas e mais"><br><b>Fórmulas e mais</b><br>LaTeX, destaque, teclas, notas de rodapé, avisos e seções recolhíveis.</td>
</tr>
</table>

### Texto e código lado a lado

Edite o texto formatado, o código Markdown ou os dois ao mesmo tempo.

<img src="docs/pt/dividido.webp" alt="Texto e código lado a lado">

### Diagramas editados no próprio desenho

Arraste para ligar, troque formas, agrupe objetos. O resultado é código Mermaid comum no seu arquivo.

<img src="docs/pt/diagrama.webp" alt="Diagramas editados no próprio desenho">

### Tema escuro

Claro e escuro, com três estilos de leitura.

<img src="docs/pt/escuro.webp" alt="Tema escuro">

## O que já faz

- Edita o texto já formatado, direto no código ou com os dois lado a lado.
- Abre uma pasta inteira, com links entre os documentos, busca, sumário e "citado em".
- O nome da pasta abre a página dela: `pasta/index.md`, `pasta/pasta.md` ou `pasta.md` ao lado.
- Salva sozinho e muda no arquivo só o trecho editado. Se o arquivo mudou em outro programa, guarda as duas versões.
- Tabelas, imagens, listas de tarefas, avisos, notas de rodapé, fórmulas em LaTeX e seções recolhíveis.
- Diagramas Mermaid editados no próprio desenho: arrastar para ligar, trocar formas, agrupar.
- Tema claro e escuro e três estilos de leitura.
- Em português e inglês. Segue o idioma do computador, e dá para trocar na tela inicial.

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
| `interface/idiomas` | As traduções, um arquivo por idioma |
| `interface/exemplo` | O caderno de exemplo, em cada idioma |
| `src-tauri` | A parte nativa: abre, lista e grava os arquivos (`arquivos.rs`) e a barra de menus do Mac (`mac.rs`) |
| `ferramentas` | `montar.js` junta a interface em `dist/`; `fotos.js` tira as fotos desta página |

## Traduzir

Os textos no código estão em português, e cada arquivo de `interface/idiomas` leva esses textos para outro idioma. Para criar um, copie o `en.json` com o código do idioma (`es.json`, por exemplo), troque `_nome` (o nome dele) e `_local` e traduza os valores. O `npm run teste` aponta o que faltar.

## Bibliotecas

[Tauri](https://tauri.app), [Mermaid](https://mermaid.js.org), [KaTeX](https://katex.org) e [Preact](https://preactjs.com). Fontes Newsreader, Inter, JetBrains Mono e STIX Two Math. As licenças estão em [LICENCAS-DE-TERCEIROS.md](LICENCAS-DE-TERCEIROS.md).

## Licença

Copyright © 2026 [Erick Leão](https://github.com/erick-leao). O Lauda é software livre, sob a [GPL 3.0](LICENSE): você pode usar, estudar, modificar e distribuir. Quem distribuir uma versão modificada precisa entregar o código dela com a mesma licença. O programa vem sem garantia.
