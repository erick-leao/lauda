<p align="center"><img src="src-tauri/icons/icon.png" width="112" alt=""></p>
<h1 align="center">Lauda</h1>
<p align="center">Editor de Markdown para Windows, Mac e Linux, leve e sem instalação.</p>
<p align="center"><a href="README.md">English</a> · <b>Português</b></p>

<img src="docs/pt/geral.webp" alt="O Lauda com uma pasta aberta: lista de arquivos à esquerda, documento formatado no meio, sumário e links à direita">

## Baixar

| Sistema | Arquivo |
| --- | --- |
| Windows 10 ou 11 | [Lauda-windows.exe](https://github.com/erick-leao/lauda/releases/latest/download/Lauda-windows.exe) |
| Mac (macOS 13 ou mais novo, Apple ou Intel) | [Lauda-mac.dmg](https://github.com/erick-leao/lauda/releases/latest/download/Lauda-mac.dmg) |
| Linux, sem instalar | [Lauda-linux.AppImage](https://github.com/erick-leao/lauda/releases/latest/download/Lauda-linux.AppImage) |
| Ubuntu 22.04, Debian 12 ou mais novos | [Lauda-linux.deb](https://github.com/erick-leao/lauda/releases/latest/download/Lauda-linux.deb) |

O Lauda ainda é novo. Vale guardar uma cópia da sua pasta. Veja [o que mudou em cada versão](https://github.com/erick-leao/lauda/releases).

O Lauda ainda não tem assinatura digital, então o sistema mostra um aviso na primeira vez que você abre:

- **Windows:** o navegador pode segurar o arquivo por ele ser novo. Na lista de downloads, escolha manter. Ao abrir, clique em **Mais informações** e depois em **Executar assim mesmo**.
- **Mac:** arraste o Lauda para Aplicativos e abra. Depois do aviso, vá em **Ajustes do Sistema**, **Privacidade e Segurança**, e clique em **Abrir Mesmo Assim**.
- **Linux:** o AppImage precisa de permissão para rodar: `chmod +x Lauda-linux.AppImage`.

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
<td width="50%" valign="top"><img src="docs/pt/desenho.webp" alt="Diagramas Mermaid"><br><b>Diagramas Mermaid</b><br>Desenhados dentro do documento. Clique em um para expandir.</td>
<td width="50%" valign="top"><img src="docs/pt/formulas.webp" alt="Fórmulas e mais"><br><b>Fórmulas e mais</b><br>LaTeX, destaque, teclas, notas de rodapé, avisos e seções recolhíveis.</td>
</tr>
</table>

### Texto e código lado a lado

Edite o texto formatado, o código Markdown ou os dois ao mesmo tempo.

<img src="docs/pt/dividido.webp" alt="Texto e código lado a lado">

### Diagramas editados no próprio desenho

Arraste para ligar, troque formas, agrupe objetos. O resultado é código Mermaid comum no seu arquivo.

<img src="docs/pt/diagrama.webp" alt="Diagramas editados no próprio desenho">

Nos diagramas C4, clique em um objeto para entrar nele. O caminho no alto traz de volta.

<img src="docs/pt/c4.webp" alt="Os contêineres de um sistema em um diagrama C4, com o caminho até ele no alto">

### Tema escuro

Claro e escuro, com três estilos de leitura.

<img src="docs/pt/escuro.webp" alt="Tema escuro">

### Laudinho

O mascote que faz companhia enquanto você escreve. Você escolhe como ele é e onde fica, ou o desliga.

<img src="docs/pt/laudinho.webp" alt="O Laudinho em cima da barra de formatação, falando em um balão">

## O que já faz

- Edita o texto já formatado, direto no código ou com os dois lado a lado.
- Abre uma pasta inteira, com links entre os documentos, busca, sumário e "citado em".
- Renomeia, move e apaga pela lista: arraste um documento para outra pasta e os links e imagens continuam funcionando. O que você apaga vai para a Lixeira.
- O nome da pasta abre a página dela: `pasta/index.md`, `pasta/pasta.md` ou `pasta.md` ao lado.
- Salva sozinho e muda no arquivo só o trecho editado. Se o arquivo mudou em outro programa, guarda as duas versões.
- Tabelas, imagens, listas de tarefas, avisos, notas de rodapé, fórmulas em LaTeX e seções recolhíveis.
- Diagramas Mermaid editados no próprio desenho: arrastar para ligar, trocar formas, agrupar.
- Diagramas C4 para mostrar um sistema em níveis: clique em um objeto para ver como ele é por dentro, do contexto aos contêineres, aos componentes e às classes, e volte pelo caminho que fica no alto.
- Exporta para PDF com o visual da leitura: diagramas nítidos em qualquer zoom, texto que dá para copiar e quebras de página onde você marcou. Na versão de navegador, pela janela de impressão.
- Tema claro e escuro e três estilos de leitura.
- Em português e inglês. Segue o idioma do computador, e dá para trocar na tela inicial ou nas configurações.
- Configurações em uma janela só, pela engrenagem ou com `Ctrl ,`: idioma, tema, leitura, a animação das linhas dos diagramas e o Laudinho.
- O Laudinho, o mascote, faz companhia em cima da barra de formatação: olha para o mouse e para o cursor, digita junto com você e apronta quando o Lauda fica parado. Pegue-o pela mão para deixá-lo em qualquer ponto da tela. Nas configurações você escolhe a versão, o tamanho, o lugar e o quanto ele se mexe e fala, ou o desliga.
- De tempos em tempos, na volta de uma pausa, o Laudinho tira o chapéu e mostra o que tem dentro: um convite para [apoiar o Lauda](docs/apoiar.md). Acontece no máximo a cada três meses, some na primeira letra que você digita e dá para desligar nas configurações.

Os documentos ficam na sua pasta, em `.md` comum. O Lauda não envia nada para a internet; só imagens que o próprio documento aponta na web são baixadas para aparecer no texto. Veja [Privacidade](PRIVACY.md).

## No navegador, com Docker

Qualquer pessoa pode pôr o Lauda em um servidor, ou no próprio computador, e usar pelo navegador:

```sh
docker run -d -p 8080:8080 --restart unless-stopped ghcr.io/erick-leao/lauda
```

Abra <http://localhost:8080>, escolha um ZIP com os seus arquivos, edite e baixe tudo de volta em um ZIP. O que o Lauda não mostra, como outros arquivos, datas e pastas vazias, volta como estava.

O servidor só entrega a página: não há contas, e os seus arquivos nunca chegam a ele. Eles ficam no navegador que você está usando, mesmo que feche a página, até você apagar por lá. Um navegador pode limpar o que guarda, então baixe o ZIP quando terminar.

Funciona em HTTP comum. Para oferecer na internet, ponha atrás de um proxy com HTTPS, como o Caddy ou o Traefik. Para montar a imagem a partir do código, clone o repositório e rode `docker compose up -d`.

## No VS Code

<img src="docs/pt/vscode.webp" alt="O Lauda numa aba do VS Code: os arquivos à esquerda, o código Markdown no meio e o texto formatado à direita">

O Lauda também funciona como extensão do VS Code. Os arquivos, as abas, o salvar e o desfazer continuam com o VS Code, e o Lauda traz o texto formatado, o código lado a lado, o sumário e os diagramas.

**[Instale pela loja do VS Code](https://marketplace.visualstudio.com/items?itemName=liontech.lauda)**, ou procure por `liontech.lauda` nas Extensões. Depois abra um `.md` e clique no ícone do Lauda, no alto da aba, à direita. Os ajustes estão na [página da extensão](vscode/README.md).

Sem a loja, baixe [`Lauda-vscode.vsix`](https://github.com/erick-leao/lauda/releases/latest/download/Lauda-vscode.vsix) do último release. Nas Extensões, clique em **···**, escolha **Instalar do VSIX…** e aponte o arquivo. O duplo clique não serve: no Windows ele abre o instalador do Visual Studio, que é outro programa.

## Rodar a partir do código

Precisa de [Node 22](https://nodejs.org), [Rust](https://rustup.rs) e dos [pré-requisitos do Tauri](https://v2.tauri.app/start/prerequisites/).

```sh
npm install
npm run tauri -- build --no-bundle
```

O programa sai em `src-tauri/target/release/`. No Mac, troque `--no-bundle` por `--bundles app` para montar o `Lauda.app`. Ele usa o navegador que já vem no sistema: WebView2 no Windows, WebKit no Mac (macOS 13 ou mais novo) e WebKitGTK 4.1 no Linux.

A extensão do VS Code só precisa do Node. Ela sai em `saida/`:

```sh
npm ci && npm ci --prefix vscode
npm run montar:vscode && npm run pacote:vscode
```

## Testes

```sh
npm run teste                                        # as regras: Markdown, diagramas, salvar, conflitos, traduções
npm run montar && cargo test --manifest-path src-tauri/Cargo.toml   # leitura e gravação
npm run teste:app                                    # abre o app e usa de verdade
npm run teste:navegador                              # o mesmo na versão de navegador, já aberta em localhost:8080
npm run teste:vscode                                 # o mesmo na extensão do VS Code, com o pacote já montado
```

O `teste:app` abre o app e usa o teclado e o mouse. No Linux precisa de `webkit2gtk-driver`, `xvfb` e `openbox`. No Mac, monte antes com `npm run tauri -- build --bundles app --features teste`; no Windows, com `npm run tauri -- build --no-bundle --config src-tauri/tauri.teste-windows.json`. Essas montagens são só para teste. O `teste:navegador` usa o Playwright: rode `npx playwright install chromium` uma vez. O `teste:vscode` abre um VS Code separado, sem mexer no seu; `VSCODE` aponta para outro comando `code`.

## Como o código está dividido

A interface é feita com [Vue](https://vuejs.org) (Composition API), TypeScript e [Tailwind CSS](https://tailwindcss.com). Os nomes no código estão em inglês; os comentários e os textos do app, em português.

| Pasta | O que tem |
| --- | --- |
| `src/modules` | O app, uma pasta por assunto (abaixo) |
| `src/App.vue`, `src/VsCodeApp.vue` | Juntam os módulos na janela, ou numa aba do VS Code |
| `src/layouts`, `src/components`, `src/composables`, `src/stores`, `src/services`, `src/config`, `src/utils`, `src/types` | O que todos os módulos podem usar: a moldura da janela, peças comuns, o tema, as traduções e o caminho até a parte nativa |
| `src/assets` | Os estilos e o caderno de exemplo, em cada idioma |
| `src-tauri` | A parte nativa: abre, lista, grava e move os arquivos (`arquivos.rs`), a Lixeira de cada sistema (`lixeira.rs`), a gravação em PDF (`pdf.rs`) e a barra de menus do Mac (`mac.rs`) |
| `docker`, `Dockerfile`, `compose.yaml` | A versão de navegador, servida por HTTP. Nela, `src/services/browser` faz o trabalho da parte nativa, com os arquivos guardados no navegador |
| `vscode` | A extensão do VS Code. Nela, `vscode/src` faz o trabalho da parte nativa, e o texto pertence ao VS Code |
| `testes/app`, `testes/navegador`, `testes/vscode` | Os testes que abrem o app, a página ou o VS Code, e usam |
| `ferramentas` | `fotos.js` e `fotos-vscode.js` tiram as fotos desta página, `loja.js` monta o pacote da Microsoft Store a partir de `src-tauri/loja`, e `vscode.js`, o da extensão |

| Módulo | O que faz | Usa |
| --- | --- | --- |
| `mermaid` | Lê, muda, escreve e desenha os diagramas | |
| `markdown` | Leva o Markdown para o texto formatado e de volta, mudando só o trecho editado | `mermaid` |
| `workspace` | A pasta aberta: lista de arquivos, links entre eles, renomear, mover e apagar, salvar e conflitos | `markdown` |
| `editor` | O editor de texto, formatado e em código | `workspace`, `markdown`, `mermaid` |
| `outline` | O painel com os títulos e os links | `editor`, `workspace`, `markdown` |
| `pdf` | Exportar o documento para PDF | `editor`, `workspace`, `markdown`, `mermaid` |
| `search` | A busca na pasta inteira | `workspace`, `markdown` |
| `mascot` | O Laudinho: o desenho, as cenas e o que ele diz | `pdf`, `editor`, `workspace` |
| `settings` | A janela de configurações | `mascot`, `workspace` |
| `home` | A tela inicial | `settings`, `workspace` |
| `diagram` | O editor de diagramas | `mermaid` |

Dentro de um módulo, a tela e a lógica ficam separadas:

| Pasta | O que tem |
| --- | --- |
| `types` | O formato dos dados |
| `domain` | Regras que não conhecem a tela nem o computador |
| `services` | Arquivos, navegador e bibliotecas |
| `stores` | O estado, com [Pinia](https://pinia.vuejs.org) |
| `composables` | O que a tela faz |
| `components`, `views` | O que a tela mostra, em arquivos `.vue` |
| `index.ts` | O que os outros módulos podem usar |

Cada pasta só conhece as que estão acima dela na tabela, e um módulo só usa os que estão listados para ele, sempre pelo `index.ts`. O `src/architecture.spec.ts` confere essas regras no `npm run teste`. O arquivo de teste (`.spec.ts`) fica ao lado do que ele testa.

## Traduzir

Os textos no código estão em português, e cada arquivo de `src/config/i18n` leva esses textos para outro idioma. Para criar um, copie o `en.json` com o código do idioma (`es.json`, por exemplo), troque `_nome` (o nome dele) e `_local`, traduza os valores e ponha o arquivo na lista de `index.ts`. O `npm run teste` aponta o que faltar.

## Bibliotecas

[Tauri](https://tauri.app), [Mermaid](https://mermaid.js.org), [KaTeX](https://katex.org), [Vue](https://vuejs.org), [Pinia](https://pinia.vuejs.org), [Tailwind CSS](https://tailwindcss.com) e [zip.js](https://gildas-lormeau.github.io/zip.js/). Fontes Newsreader, Inter, JetBrains Mono e STIX Two Math. As licenças estão em [LICENCAS-DE-TERCEIROS.md](LICENCAS-DE-TERCEIROS.md).

## Apoie

O Lauda é grátis para todo mundo. Se ele ajuda você, veja [como apoiar](docs/apoiar.md): pelo GitHub Sponsors, por Pix ou sem gastar nada.

## Licença

Copyright © 2026 [Erick Leão](https://github.com/erick-leao). O Lauda é software livre, sob a [GPL 3.0](LICENSE): você pode usar, estudar, modificar e distribuir. Quem distribuir uma versão modificada precisa entregar o código dela com a mesma licença. O programa vem sem garantia.
